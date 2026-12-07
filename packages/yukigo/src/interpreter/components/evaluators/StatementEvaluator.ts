import {
  type ASTNode,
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
} from "yukigo-ast";
import {
  Constructor as EvaluatorConstructor,
  EvaluatorBase,
} from "./BaseEvaluator.js";
import { evaluateTry } from "./tryStatement.js";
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
  RuntimeClass,
  RuntimeObject,
  YuBoolean,
  YuNil,
  YuString,
  YuValue,
} from "../../primitives/index.js";
import { InterpreterError } from "../../errors.js";
import { boolean, Environment, isTrue } from "../../utils.js";
import { OOPCollector } from "../EnvBuilder.js";
import {
  getClassFields,
  getClassInitializers,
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
        if (!(condition instanceof YuBoolean))
          return new FailCommand(
            new InterpreterError(
              "If",
              `Expected boolean in condition and got ${condition.getType()}`,
            ),
          );
        const isTrue = condition.value;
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
    visitTry(node: Try): ExecutionCommand {
      return evaluateTry(node, this.context, (expr) => this.evaluate(expr));
    }

    visitRaise(node: Raise): ExecutionCommand {
      return new BindCommand(this.evaluate(node.body), (msg) => {
        if (msg instanceof RuntimeObject) return new RaiseCommand(msg);

        const msgStr = msg.toJSON();
        if (typeof msgStr !== "string") {
          return new RaiseCommand(
            new InterpreterError("Raise", msg.toString()),
          );
        }
        return new RaiseCommand(new InterpreterError("Raise", msgStr));
      });
    }
    visitPrint(node: Print): ExecutionCommand {
      return new BindCommand(this.evaluate(node.expression), (res) => {
        console.log(res);
        return new StepCommand(YuNil.getInstance());
      });
    }
    visitVariable(node: Variable): ExecutionCommand {
      const name = node.identifier.value;
      return new BindCommand(this.evaluate(node.expression), (value) => {
        this.context.define(name, value);
        return boolean(true);
      });
    }
    visitAssignment(node: Assignment): ExecutionCommand {
      if (!this.context.config.mutability) {
        return new FailCommand(
          new InterpreterError(
            "Assignment",
            `Cannot reassign variable '${node.identifier.value}': mutability is disabled`,
          ),
        );
      }

      const name = node.identifier.value;
      return new BindCommand(this.evaluate(node.expression), (value) => {
        const onReplace = (scope: Environment) => {
          if (scope.has("self")) {
            const self = scope.get("self");
            if (self instanceof RuntimeObject && self.fields.has(name))
              self.fields.set(name, value);
          }
        };

        if (!this.context.replace(name, value, onReplace))
          return new FailCommand(
            new InterpreterError(
              "Assignment",
              `Cannot assign to undefined variable: ${name}`,
            ),
          );

        return new StepCommand(value);
      });
    }

    visitQuery(node: Query): ExecutionCommand {
      return getLogicEngine(this, this.context).solveQuery(node);
    }
    visitAttribute(node: Attribute): ExecutionCommand {
      const name = node.identifier.value;
      return new BindCommand(this.evaluate(node.expression), (value) => {
        this.context.define(name, value);
        return boolean(true);
      });
    }
    visitObject(node: Object): ExecutionCommand {
      const identifier = node.identifier.value;
      const collector = new OOPCollector(this.context);
      node.expression.accept(collector);

      const fields = collector.collectedFields;
      const methods = collector.collectedMethods;

      const extendsSymbol = (node as any).extendsSymbol?.value;
      if (extendsSymbol) {
        const classDef = this.context.lookup(extendsSymbol);
        if (classDef && classDef instanceof RuntimeClass) {
          const classFields = getClassFields(classDef, this.context);
          for (const [k, v] of classFields.entries()) {
            if (!fields.has(k)) {
              fields.set(k, v);
            }
          }
        }
      }

      const runtimeObject = new RuntimeObject(
        identifier,
        extendsSymbol || "",
        fields,
        methods,
        "literal",
      );

      // Inherited initializers first, then the object's own ones, which
      // override inherited fields with the same name.
      const initializers = new Map<string, ASTNode>();
      if (extendsSymbol) {
        const classDef = this.context.lookup(extendsSymbol);
        if (classDef instanceof RuntimeClass) {
          for (const [field, expr] of getClassInitializers(classDef, this.context)) {
            initializers.set(field, expr);
          }
        }
      }
      for (const [field, expr] of collector.fieldInitializers) {
        initializers.set(field, expr);
      }

      const extendsArgs: Expression[] = (node as any).extendsArgs ?? [];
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
      return new BindCommand(this.evaluate(node.expression), (val) => {
        if (isTrue(val))
          return new StepCommand(
            new LogicResult([new LogicAnswer(true, new Map())]),
          );
        return new BacktrackCommand();
      });
    }
  };
}
