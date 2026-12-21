import {
  Application,
  Call,
  CompositionExpression,
  ConsExpression,
  DataExpression,
  type RecordUpdate,
  Exist,
  ExpressionVisitor,
  type FunctorExpression,
  type LogicVariable,
  Findall,
  Forall,
  Goal,
  GuardedExpression,
  Lambda,
  LetInExpression,
  ListComprehension,
  New,
  Not,
  Generator as YuGenerator,
  Otherwise,
  RangeExpression,
  Send,
  SymbolPrimitive,
  TupleExpression,
  SetPrimitive,
  MapPrimitive,
  type Expression,
  Return,
  Sequence,
  Super,
  UnguardedBody,
  VariablePattern,
  TypeCast,
  NamedArgument,
  FieldAccess,
  OuterSelf,
  Self,
} from "yukigo-ast";
import {
  BindCommand,
  ExecutionCommand,
  FailCommand,
  RaiseCommand,
  StepCommand,
} from "../kernel/commands.js";
import { Constructor, EvaluatorBase } from "./BaseEvaluator.js";
import { InterpreterError } from "../../errors.js";
import {
  YuValue,
  EquationRuntime,
  RuntimeClass,
  RuntimeFunction,
  RuntimeObject,
  YuArray,
  YuTuple,
} from "../../primitives/index.js";
import { buildMap, buildSet } from "../values/collections.js";
import { boolean, EnvStack, error, isTrue, raise } from "../../utils.js";
import { EnvBuilderVisitor } from "../EnvBuilder.js";
import { buildData, updateData } from "../dataTypes.js";
import {
  getClassFields,
  getClassInitializers,
  getLogicEngine,
} from "./utils.js";
import {
  initializationSteps,
  positionalArguments,
  initializeObject,
  namedArguments,
} from "./objectInitialization.js";

export function ExpressionEvaluator<TBase extends Constructor<EvaluatorBase>>(
  Base: TBase,
) {
  return class
    extends Base
    implements Partial<ExpressionVisitor<ExecutionCommand>>
  {
    /** A set of the elements' values, without duplicates under `Equal` */
    visitSetPrimitive(node: SetPrimitive): ExecutionCommand {
      return new BindCommand(this.evaluateAll(node.elements), (values) => buildSet((values as YuArray).items, this.context));
    }
    /** A map of the entries' values, a repeated key keeping its last value */
    visitMapPrimitive(node: MapPrimitive): ExecutionCommand {
      return new BindCommand(this.evaluateAll(node.entries.flat()), (values) => {
        const items = (values as YuArray).items;
        const entries = node.entries.map((_, i): [YuValue, YuValue] => [items[2 * i], items[2 * i + 1]]);
        return buildMap(entries, this.context);
      });
    }
    /** The values of `nodes`, evaluated in order, as a list. */
    evaluateAll(nodes: Expression[]): ExecutionCommand {
      const results: YuValue[] = [];
      const next = (index: number): ExecutionCommand =>
        index >= nodes.length
          ? new StepCommand(new YuArray(results))
          : new BindCommand(this.evaluate(nodes[index]), (value) => {
              results.push(value);
              return next(index + 1);
            });
      return next(0);
    }
    visitTupleExpr(node: TupleExpression): ExecutionCommand {
      const results: YuValue[] = [];
      const evaluateNext = (index: number): ExecutionCommand => {
        if (index >= node.elements.length)
          return new StepCommand(new YuTuple(results));
        return new BindCommand(this.evaluate(node.elements[index]), (val) => {
          results.push(val);
          return evaluateNext(index + 1);
        });
      };
      return evaluateNext(0);
    }
    visitDataExpr(node: DataExpression): ExecutionCommand {
      return buildData(node, this.context, (expr) => this.evaluate(expr));
    }
    visitRecordUpdate(node: RecordUpdate): ExecutionCommand {
      return new BindCommand(this.evaluate(node.expression), (raw) =>
        new BindCommand(this.context.forceValue(raw), (value) =>
          updateData(value, node.contents, (expr) => this.evaluate(expr)),
        ),
      );
    }
    visitConsExpr(node: ConsExpression): ExecutionCommand {
      return this.context.lazyRuntime.evaluateCons(node, this);
    }
    visitLetInExpr(node: LetInExpression): ExecutionCommand {
      const oldEnv = this.context.env;
      this.context.pushEnv();
      const declarations = node.declarations.statements;
      new EnvBuilderVisitor(this.context).hoistFunctions(declarations);
      const restore = (result: YuValue): ExecutionCommand => {
        this.context.env = oldEnv;
        return new StepCommand(result);
      };
      // Functions are hoisted; any other declaration runs in order.
      const evaluateNext = (index: number): ExecutionCommand => {
        if (index >= declarations.length) {
          return new BindCommand(this.evaluate(node.expression), restore);
        }
        const declaration = declarations[index];
        if (declaration instanceof Function) {
          return evaluateNext(index + 1);
        }
        return new BindCommand(this.evaluate(declaration), () =>
          evaluateNext(index + 1),
        );
      };
      return evaluateNext(0);
    }
    /** A call: positional arguments in order, then `NamedArgument`s by parameter name. */
    visitCall(node: Call): ExecutionCommand {
      return new BindCommand(this.evaluate(node.callee), (callee) => {
        const args: YuValue[] = [];
        const named = new Map<string, YuValue>();
        const evaluateArgs = (index: number): ExecutionCommand => {
          if (index < node.args.length) {
            const arg = node.args[index];
            if (arg instanceof NamedArgument || arg.constructor.name === "NamedArgument") {
              const namedArg = arg as NamedArgument;
              const name = namedArg.identifier.value;
              if (named.has(name))
                return raise(error("Call", `'${callee instanceof RuntimeFunction ? callee.name : "call"}' got '${name}' twice`));
              return new BindCommand(this.evaluate(namedArg.expression), (val) => {
                named.set(name, val);
                return evaluateArgs(index + 1);
              });
            }
            return new BindCommand(this.evaluate(arg), (val) => {
              args.push(val);
              return evaluateArgs(index + 1);
            });
          }

          if (!(callee instanceof RuntimeFunction))
            return new FailCommand(
              new InterpreterError("Call", "Target is not a function"),
            );

          return this.context.funcRuntime.apply(callee, args, named.size > 0 ? named : undefined);
        };
        return evaluateArgs(0);
      });
    }
    visitOtherwise(node: Otherwise): ExecutionCommand {
      return boolean(true);
    }
    visitCompositionExpression(node: CompositionExpression): ExecutionCommand {
      return new BindCommand(this.evaluate(node.left), (f) => {
        return new BindCommand(this.evaluate(node.right), (g) => {
          if (
            !(f instanceof RuntimeFunction) ||
            !(g instanceof RuntimeFunction)
          ) {
            return new FailCommand(
              new InterpreterError(
                "Composition",
                "Both operands of (.) must be functions",
              ),
            );
          }

          const F_REF = "__internal_f";
          const G_REF = "__internal_g";
          const PARAM_NAME = "__x";

          const compositionBody = new Application(
            new SymbolPrimitive(F_REF),
            new Application(
              new SymbolPrimitive(G_REF),
              new SymbolPrimitive(PARAM_NAME),
            ),
          );

          const patterns = [
            new VariablePattern(new SymbolPrimitive(PARAM_NAME)),
          ];
          const equation: EquationRuntime = {
            patterns,
            body: new UnguardedBody(
              new Sequence([new Return(compositionBody)]),
            ),
          };

          const privateScope = new Map<string, YuValue>();
          privateScope.set(F_REF, f);
          privateScope.set(G_REF, g);

          const capturedEnv: EnvStack = {
            head: privateScope,
            tail: this.context.env,
          };
          const func = new RuntimeFunction(
            1,
            [equation],
            `<(${f.identifier} . ${g.identifier})>`,
            [],
            capturedEnv,
          );
          return new StepCommand(func);
        });
      });
    }

    visitLambda(node: Lambda): ExecutionCommand {
      const patterns = node.parameters;
      const equation: EquationRuntime = {
        patterns,
        body: new UnguardedBody(new Sequence([new Return(node.body)])),
      };
      const func = new RuntimeFunction(
        patterns.length,
        [equation],
        "<lambda>",
        [],
        this.context.env,
      );
      return new StepCommand(func);
    }
    public visitGuardedExpression(expr: GuardedExpression): ExecutionCommand {
      const tryNextGuard = (guardIndex: number): ExecutionCommand => {
        if (guardIndex >= expr.guards.length) {
          return new RaiseCommand(
            new InterpreterError(
              "PatternMatch",
              "Non-exhaustive guards in equation: the pattern matched but no guard succeeded.",
            ),
          );
        }

        const guard = expr.guards[guardIndex];
        return new BindCommand(this.evaluate(guard.condition), (cond) => {
          if (!isTrue(cond)) return tryNextGuard(guardIndex + 1);
          return this.evaluate(guard.body);
        });
      };

      return tryNextGuard(0);
    }
    visitApplication(node: Application): ExecutionCommand {
      const { funcRuntime } = this.context;
      return new BindCommand(this.evaluate(node.functionExpr), (func) => {
        if (!(func instanceof RuntimeFunction)) {
          return new FailCommand(
            new InterpreterError("Application", "Cannot apply non-function"),
          );
        }

        const applyFuncToNode = (func: RuntimeFunction): ExecutionCommand =>
          new BindCommand(this.evaluate(node.parameter), (arg) => {
            return funcRuntime.applyArguments(func, [() => arg]);
          });

        if (func.arity === 0) {
          return new BindCommand(
            funcRuntime.applyArguments(func),
            (resultOfFunc) => {
              if (!(resultOfFunc instanceof RuntimeFunction))
                return new FailCommand(
                  new InterpreterError(
                    "Application",
                    "Cannot apply non-function result of arity-0 function",
                  ),
                );
              return applyFuncToNode(resultOfFunc);
            },
          );
        }

        return applyFuncToNode(func);
      });
    }
    visitExist(node: Exist): ExecutionCommand {
      return getLogicEngine(this, this.context).solveGoalLike(node);
    }

    visitNot(node: Not): ExecutionCommand {
      return getLogicEngine(this, this.context).solveNot(node);
    }
    visitFindall(node: Findall): ExecutionCommand {
      return getLogicEngine(this, this.context).solveFindall(node);
    }
    visitForall(node: Forall): ExecutionCommand {
      return getLogicEngine(this, this.context).solveForall(node);
    }

    visitGoal(node: Goal): ExecutionCommand {
      return getLogicEngine(this, this.context).solveGoalLike(node);
    }
    /** A logic variable read by an evaluated expression: its value in this activation. */
    visitLogicVariable(node: LogicVariable): ExecutionCommand {
      return new StepCommand(this.context.lookup(node.identifier.value));
    }
    /** A compound term is data, not something to evaluate. */
    visitFunctorExpression(node: FunctorExpression): ExecutionCommand {
      return raise(
        error("FunctorExpression", `${node.identifier.value}/${node.args.length} is not a function`),
      );
    }
    /** The enclosing instance of the running inner instance: of class `className`, or the nearest. */
    visitOuterSelf(node: OuterSelf): ExecutionCommand {
      return this.context.objRuntime.outerSelf(node.className?.value);
    }

    visitFieldAccess(node: FieldAccess): ExecutionCommand {
      return new BindCommand(this.evaluate(node.receiver), (receiver) =>
        this.context.objRuntime.readField(receiver, node.name.value),
      );
    }
    visitSend(node: Send): ExecutionCommand {
      if (node.receiver instanceof Super) {
        const methodName = node.selector.value;
        const args: YuValue[] = [];
        const evaluateNextArg = (index: number): ExecutionCommand => {
          if (index >= node.args.length) {
            return this.context.objRuntime.dispatchSuper(methodName, args, node.signature);
          }
          return new BindCommand(this.evaluate(node.args[index]), (val) => {
            args.push(val);
            return evaluateNextArg(index + 1);
          });
        };
        return evaluateNextArg(0);
      }

      return new BindCommand(this.evaluate(node.receiver), (receiver) => {
        const methodName = node.selector.value;
        const args: YuValue[] = [];
        const evaluateNextArg = (index: number): ExecutionCommand => {
          if (index >= node.args.length) {
            return this.context.objRuntime.dispatch(receiver, methodName, args, { signature: node.signature, toSelf: node.receiver instanceof Self });
          }
          return new BindCommand(this.evaluate(node.args[index]), (val) => {
            args.push(val);
            return evaluateNextArg(index + 1);
          });
        };
        return evaluateNextArg(0);
      });
    }

    visitNew(node: New): ExecutionCommand {
      if (node.qualifier !== undefined) {
        return new BindCommand(this.evaluate(node.qualifier), (qualifier) => this.instantiateMember(node, qualifier));
      }
      const className = node.identifier.value;
      const classDef = this.context.lookup(className);
      if (!(classDef instanceof RuntimeClass))
        return new FailCommand(
          new InterpreterError("New", `${className} is not a class.`),
        );
      return this.instantiate(node, classDef);
    }

    /** `new` of a member class of a class, or of an object's class; the object becomes the enclosing instance. */
    public instantiateMember(node: New, qualifier: YuValue): ExecutionCommand {
      const member = this.context.objRuntime.memberClassOf(qualifier, node.identifier.value);
      if (member === undefined) {
        return new FailCommand(new InterpreterError("New", `${node.identifier.value} is not a member class of ${qualifier.toString()}.`));
      }
      return this.instantiate(node, member, qualifier instanceof RuntimeObject ? qualifier : undefined);
    }

    /**
     * Creates and initializes an instance of `classDef`. An instance of an
     * inner class belongs to `outer`, or else to the enclosing instance in
     * scope; there must be one.
     */
    public instantiate(node: New, classDef: RuntimeClass, outer?: RuntimeObject): ExecutionCommand {
      const enclosing = classDef.inner ? (outer ?? this.context.objRuntime.enclosingInstance(classDef)) : undefined;
      if (classDef.inner && enclosing === undefined) {
        return new FailCommand(new InterpreterError("New", `No enclosing instance for ${classDef.identifier}.`));
      }
      const instance = classDef.instantiate(node.identifier.value);
      instance.outer = enclosing;
      instance.fields = getClassFields(classDef, this.context);

      const steps = initializationSteps(
        getClassInitializers(classDef, this.context),
        namedArguments(node.args),
      );
      return initializeObject(this, this.context, instance, steps, positionalArguments(node.args), node.signature);
    }

    visitListComprehension(node: ListComprehension): ExecutionCommand {
      return this.context.lazyRuntime.evaluateListComprehension(node, this);
    }
    visitGenerator(node: YuGenerator): ExecutionCommand {
      return this.evaluate(node.expression);
    }
    visitRangeExpression(node: RangeExpression): ExecutionCommand {
      return this.context.lazyRuntime.evaluateRange(node, this);
    }
    /** The language's `values.cast` on the value, or the value itself without one. */
    visitTypeCast(node: TypeCast): ExecutionCommand {
      const cast = this.context.config.values?.cast;
      if (cast === undefined) {
        return node.expression.accept(this);
      }
      return new BindCommand(node.expression.accept(this), (raw) =>
        new BindCommand(this.context.forceValue(raw), (value) => cast(value, node.body, this.context)));
    }
  };
}
