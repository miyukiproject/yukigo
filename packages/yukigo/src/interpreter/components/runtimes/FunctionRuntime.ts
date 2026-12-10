import {
  Sequence,
  Function,
  NativeBody,
  UnguardedBody,
  Visitor,
  GuardedExpression,
} from "yukigo-ast";
import { Bindings } from "../../index.js";
import { PatternMatcher } from "../PatternMatcher.js";
import { boolean, PrimitiveThunk, isTrue, raise, error } from "../../utils.js";
import { InterpreterError } from "../../errors.js";
import { EnvBuilderVisitor } from "../EnvBuilder.js";
import { EvaluatorFactory, RuntimeContext } from "../RuntimeContext.js";
import { Evaluator } from "../evaluators/BaseEvaluator.js";
import {
  ExecutionCommand,
  StepCommand,
  BindCommand,
  FailCommand,
  RaiseCommand,
  BarrierCommand,
  ReturnSignal,
  BreakSignal,
  ContinueSignal,
  type Signal,
} from "../kernel/commands.js";
import { YuValue } from "../../primitives/YuValue.js";
import {
  RuntimeFunction,
  isRuntimeFunction,
  EquationRuntime,
  YuNil,
  RuntimeClass,
} from "../../primitives/index.js";

class NonExhaustivePatterns extends InterpreterError {
  constructor(funcName: string) {
    super("PatternMatch", `Non-exhaustive patterns in '${funcName}'`);
  }
}

export class FunctionRuntime {
  constructor(private context: RuntimeContext) {}

  public apply(func: RuntimeFunction, args: YuValue[]): ExecutionCommand {
    const funcName = func.identifier;
    const selfContext = this.context;
    const equations = func.equations;
    const oldEnv = this.context.env;

    const tryNextEquation = (eqIndex: number): ExecutionCommand => {
      if (eqIndex >= equations.length) {
        this.context.setEnv(oldEnv);
        return raise(new NonExhaustivePatterns(func.name));
      }

      const eq = equations[eqIndex];
      if (eq.patterns.length !== args.length)
        return tryNextEquation(eqIndex + 1);

      const bindings: Bindings = [];

      return new BindCommand(
        this.patternsMatch(eq, args, bindings),
        (matchRes) => {
          if (!isTrue(matchRes)) { 
            return tryNextEquation(eqIndex + 1);
          }

          const localEnv = new Map<string, YuValue>(bindings);
          if (func.closure) {
            this.context.setEnv(func.closure);
          }
          this.context.pushEnv(localEnv);

          const nextWithEnvRestore = (res: YuValue): StepCommand => {
            this.context.setEnv(oldEnv);
            return new StepCommand(res);
          };

          const dummyVisitor = this.context.evaluatorFactory!(this.context);
          const BaseVisitor = dummyVisitor.constructor as new (
            ctx: RuntimeContext,
          ) => Evaluator & {
            visitGuardedExpression(
              expr: GuardedExpression,
            ): ExecutionCommand;
          };

          class GuardBacktrackingVisitor extends BaseVisitor {
            override visitGuardedExpression(
              expr: GuardedExpression,
            ): ExecutionCommand {
              const tryNextGuard = (guardIndex: number): ExecutionCommand => {
                if (guardIndex >= expr.guards.length) {
                  selfContext.setEnv(oldEnv);
                  return tryNextEquation(eqIndex + 1);
                }
                const guard = expr.guards[guardIndex];
                return new BindCommand(
                  this.evaluate(guard.condition),
                  (cond) => {
                    if (!isTrue(cond)) {
                      return tryNextGuard(guardIndex + 1);
                    }
                    return this.evaluate(guard.body);
                  },
                );
              };
              return tryNextGuard(0);
            }
          }

          const evaluatorFactory: EvaluatorFactory = (ctx) =>
            new GuardBacktrackingVisitor(ctx);
          return eq.body.accept({
            visitUnguardedBody: (b: UnguardedBody) => {
              return new BindCommand(
                this.evaluateSequence(
                  b.sequence,
                  this.context,
                  evaluatorFactory,
                ),
                nextWithEnvRestore,
              );
            },

            visitNativeBody: (b: NativeBody) => {
              const nativeImpl = this.context.config.nativeProviders.get(
                this.nativeKey(b, funcName),
              );

              if (nativeImpl) {
                const capturedContext = this.context.clone();
                return new BindCommand(
                  nativeImpl(this.nativeSelf(), args, capturedContext),
                  nextWithEnvRestore,
                );
              }

              const voidObj = this.context.lookup("void");
              return nextWithEnvRestore(voidObj ?? YuNil.getInstance());
            },
            fallback: (node) => {
              return new RaiseCommand(
                new InterpreterError(
                  "FunctionRuntime.apply",
                  `Unexpected node: ${node.toJSON()}`,
                ),
              );
            },
          } as Visitor<ExecutionCommand>);
        },
      );
    };

    // A `return` anywhere in the body leaves this application with its value.
    // A `break` or `continue` does not cross it: it becomes an error here.
    const returnHere = (signal: Signal): ExecutionCommand | undefined => {
      if (signal instanceof BreakSignal || signal instanceof ContinueSignal) {
        this.context.setEnv(oldEnv);
        return new RaiseCommand(signal.outsideLoop());
      }
      if (!(signal instanceof ReturnSignal)) {
        return undefined;
      }
      this.context.setEnv(oldEnv);
      return new StepCommand(signal.value);
    };
    return new BarrierCommand(returnHere, tryNextEquation(0));
  }

  public applyArguments(
    func: RuntimeFunction,
    args?: (YuValue | PrimitiveThunk)[],
  ): ExecutionCommand {
    const targetFunc = args ? func.bind(...args) : func;
    const allArgs = targetFunc.pendingArgs ?? [];

    if (allArgs.length < targetFunc.arity) return new StepCommand(targetFunc);

    const argsToConsume = allArgs.slice(0, targetFunc.arity);
    const remainingArgs = allArgs.slice(targetFunc.arity);

    const evaluatedArgs = argsToConsume.map((arg) =>
      typeof arg === "function" ? arg() : arg,
    );

    return new BindCommand(this.apply(targetFunc, evaluatedArgs), (result) => {
      if (remainingArgs.length == 0) return new StepCommand(result);
      if (!isRuntimeFunction(result))
        return new FailCommand(
          new Error(
            `[Application] Too many arguments provided. Result was '${result}' (not a function), but had ${remainingArgs.length} args left.`,
          ),
        );
      return this.applyArguments(result, remainingArgs);
    });
  }

  /**
   * The key a native body is looked up by: its own name if the language gave
   * one, `Class.method` inside a class, and the function's name otherwise.
   */
  private nativeKey(body: NativeBody, funcName = "<anonymous>"): string {
    if (body.name !== undefined) {
      return body.name;
    }
    if (!this.context.isDefined("__CONTEXT_CLASS__")) {
      return funcName;
    }
    const holder = this.context.lookup("__CONTEXT_CLASS__") as RuntimeClass;
    return `${holder.identifier}.${funcName}`;
  }

  /** The receiver a native gets: `self` in a method, nil in a function. */
  private nativeSelf(): YuValue {
    return this.context.isDefined("self")
      ? this.context.lookup("self")
      : YuNil.getInstance();
  }

  private patternsMatch(
    eq: EquationRuntime,
    args: YuValue[],
    bindings: Bindings,
  ): ExecutionCommand {
    const matchNext = (index: number): ExecutionCommand => {
      if (index >= args.length) return boolean(true);

      const matcher = new PatternMatcher(args[index], bindings, this.context);

      return new BindCommand(eq.patterns[index].accept(matcher), (res) => {
        if (!isTrue(res)) return boolean(false);
        return matchNext(index + 1);
      });
    };

    return matchNext(0);
  }

  private evaluateSequence(
    seq: Sequence,
    ctx: RuntimeContext,
    evaluatorFactory: EvaluatorFactory,
  ): ExecutionCommand {
    new EnvBuilderVisitor(ctx).hoistFunctions(seq.statements);
    const evaluator = evaluatorFactory(ctx);

    const evaluateNext = (
      index: number,
      lastResult: YuValue,
    ): ExecutionCommand => {
      if (index >= seq.statements.length) return new StepCommand(lastResult);

      const stmt = seq.statements[index];
      if (stmt.is(Function)) return evaluateNext(index + 1, lastResult);

      return new BindCommand(evaluator.evaluate(stmt), (result) => {
        return evaluateNext(index + 1, result);
      });
    };

    return evaluateNext(0, YuNil.getInstance());
  }
}
