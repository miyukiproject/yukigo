import { truthOf } from "../values/truthiness.js";
import {
  Assignment,
  Attribute,
  type Expression,
  Function,
  If,
  LogicConstraint,
  Object,
  Print,
  Query,
  Raise,
  Return,
  Self,
  Sequence,
  StatementVisitor,
  Super,
  Try,
  Variable,
  Break,
  Continue,
  For,
  ForLoop,
  Repeat,
  Switch,
  While,
  Class,
  AssignOperation,
} from "yukigo-ast";
import {
  Constructor as EvaluatorConstructor,
  EvaluatorBase,
} from "./BaseEvaluator.js";
import { evaluateTry } from "./tryStatement.js";
import { assign } from "./assignment.js";
import { EqualityComparer } from "../EqualityComparer.js";
import { displayText } from "../values/crossKind.js";
import {
  evaluateBreak,
  evaluateContinue,
  evaluateFor,
  evaluateForLoop,
  evaluateRepeat,
  evaluateSwitch,
  evaluateWhile,
} from "./loops.js";
import {
  BacktrackCommand,
  BindCommand,
  EvalCommand,
  ExecutionCommand,
  FailCommand,
  RaiseCommand,
  ReturnSignal,
  SignalCommand,
  StepCommand,
} from "../kernel/commands.js";
import {
  LogicAnswer,
  LogicResult,
  RuntimeObject,
  YuNil,
  YuString,
  YuValue,
} from "../../primitives/index.js";
import { InterpreterError } from "../../errors.js";
import { boolean, isTrue } from "../../utils.js";
import { buildClass, EnvBuilderVisitor, OOPCollector, withMemberClasses } from "../EnvBuilder.js";
import { initializeClassFields } from "../classState.js";
import {
  inheritedFrom,
  objectParents,
  getLogicEngine,
} from "./utils.js";
import {
  initializationSteps,
  initializeObject,
  namedArguments,
} from "./objectInitialization.js";

export function StatementEvaluator<
  TBase extends EvaluatorConstructor<EvaluatorBase>,
>(Base: TBase) {
  return class
    extends Base
    implements Partial<StatementVisitor<ExecutionCommand>>
  {
    visitSequence(node: Sequence): ExecutionCommand {
      if (node.opensScope) {
        return this.evaluateBlock(node);
      }
      if (node.statements.length === 0)
        return new StepCommand(YuNil.getInstance());

      const evaluateNext = (
        index: number,
        lastResult: YuValue,
      ): ExecutionCommand => {
        if (index >= node.statements.length) return new StepCommand(lastResult);

        const stmt = node.statements[index];
        return new BindCommand(this.evaluate(stmt), (result) =>
          evaluateNext(index + 1, result),
        );
      };

      return evaluateNext(0, YuNil.getInstance());
    }
    /**
     * A block with its own scope: it runs in a new frame, with the functions
     * it declares hoisted there, and the environment is restored when it
     * ends. A signal leaving it is restored by the barrier that catches it.
     */
    evaluateBlock(node: Sequence): ExecutionCommand {
      const outer = this.context.env;
      this.context.pushEnv();
      new EnvBuilderVisitor(this.context).hoistFunctions(node.statements);
      const unscoped = new Sequence(node.statements, node.loc);
      return new BindCommand(this.visitSequence(unscoped), (result) => {
        this.context.setEnv(outer);
        return new StepCommand(result);
      });
    }
    /**
     * Logic's `is` outside the logic engine (a plunit `assertion`, where every
     * variable is already bound): it holds when the left side equals the
     * value of the right one. It never assigns.
     */
    isHolds(node: AssignOperation): ExecutionCommand {
      return new BindCommand(this.evaluate(node.left), (left) =>
        new BindCommand(this.evaluate(node.right), (right) =>
          EqualityComparer.compare(left, right, this.context),
        ),
      );
    }
    visitSelf(node: Self): ExecutionCommand {
      try {
        return new StepCommand(this.context.lookup("self"));
      } catch {
        return new FailCommand(
          new InterpreterError("Self", "'self' is not defined in this context"),
        );
      }
    }
    visitSuper(node: Super): ExecutionCommand {
      let methodName: YuString;
      try {
        methodName = this.context.lookup("__METHOD_NAME__") as YuString;
      } catch (e) {
        return new FailCommand(
          new InterpreterError(
            "Super",
            "'super' keyword used outside of a method context",
          ),
        );
      }

      const args: YuValue[] = [];
      const evaluateNextArg = (index: number): ExecutionCommand => {
        if (index >= node.args.length) {
          return this.context.objRuntime.dispatchSuper(
            methodName.toJSON(),
            args,
            node.signature,
          );
        }
        return new BindCommand(this.evaluate(node.args[index]), (val) => {
          args.push(val);
          return evaluateNextArg(index + 1);
        });
      };
      return evaluateNextArg(0);
    }
    visitIf(node: If): ExecutionCommand {
      return new BindCommand(this.evaluate(node.condition), (condition) => {
        const isTrue = truthOf(condition, this.context);
        if (isTrue === undefined)
          return new FailCommand(
            new InterpreterError(
              "If",
              `Expected boolean in condition and got ${condition.getType()}`,
            ),
          );
        return isTrue ? this.evaluate(node.then) : this.evaluate(node.elseExpr);
      });
    }
    visitReturn(node: Return): ExecutionCommand {
      const value = node.body
        ? this.evaluate(node.body)
        : new StepCommand(YuNil.getInstance());
      return new BindCommand(
        value,
        (result) => new SignalCommand(new ReturnSignal(result)),
      );
    }
    visitFunction(node: Function): ExecutionCommand {
      return new StepCommand(YuNil.getInstance());
    }
    visitWhile(node: While): ExecutionCommand {
      return evaluateWhile(node, this.context, (expr) => this.evaluate(expr));
    }
    visitRepeat(node: Repeat): ExecutionCommand {
      return evaluateRepeat(node, this.context, (expr) => this.evaluate(expr));
    }
    visitForLoop(node: ForLoop): ExecutionCommand {
      return evaluateForLoop(node, this.context, (expr) => this.evaluate(expr));
    }
    visitFor(node: For): ExecutionCommand {
      return evaluateFor(node, this.context, (expr) => this.evaluate(expr));
    }
    visitSwitch(node: Switch): ExecutionCommand {
      return evaluateSwitch(node, this.context, (expr) => this.evaluate(expr));
    }
    visitBreak(node: Break): ExecutionCommand {
      return evaluateBreak(node, (expr) => this.evaluate(expr));
    }
    visitContinue(node: Continue): ExecutionCommand {
      return evaluateContinue(node);
    }
    visitTry(node: Try): ExecutionCommand {
      return evaluateTry(node, this.context, (expr) => this.evaluate(expr));
    }

    visitRaise(node: Raise): ExecutionCommand {
      return new BindCommand(
        this.evaluate(node.body),
        (raised) => new RaiseCommand(raised),
      );
    }
    /** Writes the value as the language displays it, and a newline. */
    visitPrint(node: Print): ExecutionCommand {
      return new BindCommand(this.evaluate(node.expression), (res) => {
        console.log(displayText(res, this.context));
        return new StepCommand(YuNil.getInstance());
      });
    }
    visitVariable(node: Variable): ExecutionCommand {
      const name = node.identifier.value;
      return new BindCommand(this.evaluate(node.expression), (value) => {
        // A name is declared once per local scope; the global one can be
        // redefined, as a REPL does.
        const frame = this.context.env;
        if (frame.tail !== null && frame.head.has(name)) {
          return new RaiseCommand(
            new InterpreterError("Variable", `'${name}' is already declared in this scope`),
          );
        }
        this.context.define(name, value, node.constant);
        return boolean(true);
      });
    }
    visitAssignment(node: Assignment): ExecutionCommand {
      return assign(this.context, node.identifier.value, this.evaluate(node.expression));
    }

    visitQuery(node: Query): ExecutionCommand {
      return getLogicEngine(this, this.context).solveQuery(node);
    }
    visitAttribute(node: Attribute): ExecutionCommand {
      const name = node.identifier.value;
      return new BindCommand(this.evaluate(node.expression), (value) => {
        this.context.define(name, value, node.constant);
        return boolean(true);
      });
    }
    /**
     * A class declared in a body is local to it: defined in the current frame,
     * with methods that close over it, and parents found by name there.
     */
    visitClass(node: Class): ExecutionCommand {
      const runtimeClass = buildClass(node, this.context).withScope(this.context.env);
      this.context.define(node.identifier.value, runtimeClass);
      const classes = withMemberClasses(runtimeClass);
      const initialize = (index: number): ExecutionCommand =>
        index >= classes.length
          ? new StepCommand(runtimeClass)
          : new BindCommand(initializeClassFields(this, this.context, classes[index]), () => initialize(index + 1));
      return initialize(0);
    }
    visitObject(node: Object): ExecutionCommand {
      const identifier = node.identifier.value;
      const collector = new OOPCollector(this.context);
      node.expression.accept(collector);
      collector.rejectClassMethods(identifier);

      const inherited = inheritedFrom(objectParents(node), this.context);
      const fields = new Map([...inherited.fields, ...collector.collectedFields])
      const runtimeObject = new RuntimeObject(
        identifier,
        node.extendsSymbol?.value ?? "",
        fields,
        collector.collectedMethods,
        "literal",
      )
        .withConstantFields(collector.constantFields)
        .withFieldVisibility(collector.fieldVisibility)
        .withMixins(node.includes.map((mixin) => mixin.value));
      runtimeObject.scope = this.context.env;

      // Inherited initializers first, then the object's own ones, which
      // override inherited fields with the same name.
      const initializers = new Map([
        ...inherited.initializers,
        ...collector.fieldInitializers,
      ]);

      const extendsArgs: Expression[] = node.extendsArgs ?? [];
      const steps = initializationSteps(initializers, namedArguments(extendsArgs));
      return new BindCommand(
        initializeObject(this, this.context, runtimeObject, steps),
        () => {
          this.context.define(identifier, runtimeObject);
          return new StepCommand(runtimeObject);
        },
      );
    }
    visitLogicConstraint(node: LogicConstraint): ExecutionCommand {
      const expression = node.expression;
      const holds =
        expression instanceof AssignOperation
          ? this.isHolds(expression)
          : this.evaluate(expression);
      return new BindCommand(holds, (val) => {
        if (isTrue(val))
          return new StepCommand(
            new LogicResult([new LogicAnswer(true, new Map())]),
          );
        return new BacktrackCommand();
      });
    }
  };
}
