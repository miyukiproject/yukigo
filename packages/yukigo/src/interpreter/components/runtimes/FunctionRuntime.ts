import { adopt } from "../values/numbers.js";
import { type Assignment, arityError, assignArguments } from "./arity.js";
import {
  Sequence,
  Function,
  NativeBody,
  UnguardedBody,
  Visitor,
  GuardedExpression,
  DefaultPattern,
  type Pattern,
} from "yukigo-ast";
import { Bindings } from "../../index.js";
import { PatternMatcher } from "../PatternMatcher.js";
import { boolean, type EnvStack, PrimitiveThunk, isTrue, raise } from "../../utils.js";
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
  YuNil,
  YuArray,
} from "../../primitives/index.js";

class NonExhaustivePatterns extends InterpreterError {
  constructor(funcName: string) {
    super("PatternMatch", `No equation of '${funcName}' matches its arguments`);
  }
}

export class FunctionRuntime {
  constructor(private context: RuntimeContext) {}

  /**
   * Applies `func` to positional `args` and, by parameter name, `named` ones.
   * A call no equation fits (a count, or a named argument, that none takes)
   * raises an arity error; one that fits but whose patterns do not match,
   * `No equation of 'f' matches its arguments`.
   */
  public apply(
    func: RuntimeFunction,
    args: YuValue[],
    named?: ReadonlyMap<string, YuValue>,
  ): ExecutionCommand {
    const funcName = func.identifier;
    const selfContext = this.context;
    const equations = func.equations;
    const oldEnv = this.context.env;

    const assignments = equations.map((eq) => assignArguments(eq.patterns, args, named));
    if (!assignments.some((a) => typeof a === "object")) {
      return raise(arityError(func.name, equations, args, named));
    }

    const tryNextEquation = (eqIndex: number): ExecutionCommand => {
      if (eqIndex >= equations.length) {
        this.context.setEnv(oldEnv);
        return raise(new NonExhaustivePatterns(func.name));
      }

      const eq = equations[eqIndex];
      const assignment = assignments[eqIndex];
      if (typeof assignment !== "object")
        return tryNextEquation(eqIndex + 1);

      const bindings: Bindings = [];

      return new BindCommand(
        this.patternsMatch(assignment, bindings, func.closure ?? oldEnv),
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
                  eq.returnExpr !== undefined,
                ),
                nextWithEnvRestore,
              );
            },

            visitNativeBody: (b: NativeBody) => {
              const nativeImpl = this.findNative(b, func, args.length);

              if (nativeImpl) {
                const capturedContext = this.context.clone();
                // A number the native made without its context becomes one of the language's.
                return new BindCommand(
                  nativeImpl(this.nativeSelf(), args, capturedContext),
                  (result) => nextWithEnvRestore(adopt(result, this.context)),
                );
              }

              return nextWithEnvRestore(this.unit());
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
    return new BarrierCommand(returnHere, tryNextEquation(0), true);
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
   * The native a body runs: the one registered under the body's own name if
   * the language gave one. Otherwise the key is `Holder.method` in a method
   * and the function's name outside one, tried first with the arity
   * (`Holder.method/2`), so a language can register natives per arity.
   */
  private findNative(body: NativeBody, func: RuntimeFunction, arity: number) {
    const natives = this.context.config.nativeProviders;
    if (body.name !== undefined) {
      return natives.get(body.name);
    }
    const key = func.holder ? `${func.holder.identifier}.${func.name}` : func.name;
    return natives.get(`${key}/${arity}`) ?? natives.get(key);
  }

  /** The receiver a native gets: `self` in a method, nil in a function. */
  private nativeSelf(): YuValue {
    return this.context.isDefined("self")
      ? this.context.lookup("self")
      : YuNil.getInstance();
  }

  /**
   * Matches each parameter against what the call gives it, in order. A
   * parameter left out evaluates its default first, where the function was
   * defined and with the parameters before it bound. A rest parameter binds
   * the remaining arguments as a list.
   */
  private patternsMatch(
    assignment: Assignment,
    bindings: Bindings,
    definitionEnv: EnvStack,
  ): ExecutionCommand {
    const { slots, fixed, rest } = assignment;
    const match = (pattern: Pattern, value: YuValue, index: number) =>
      new BindCommand(pattern.accept(new PatternMatcher(value, bindings, this.context)), (res) =>
        isTrue(res) ? matchNext(index + 1) : boolean(false),
      );
    const matchNext = (index: number): ExecutionCommand => {
      if (index >= slots.length) {
        if (rest !== undefined) bindings.push([rest.pattern.name.value, new YuArray(rest.values)]);
        return boolean(true);
      }
      const slot = slots[index];
      const pattern = fixed[index];
      const inner = pattern instanceof DefaultPattern ? pattern.pattern : pattern;
      if ("value" in slot) return match(inner, slot.value, index);
      return new BindCommand(this.evaluateDefault(slot.default, bindings, definitionEnv), (value) =>
        match(inner, value, index),
      );
    };
    return matchNext(0);
  }

  private evaluateDefault(
    pattern: DefaultPattern,
    bindings: Bindings,
    definitionEnv: EnvStack,
  ): ExecutionCommand {
    const saved = this.context.env;
    this.context.setEnv(definitionEnv);
    this.context.pushEnv(new Map(bindings));
    const evaluator = this.context.evaluatorFactory!(this.context);
    return new BindCommand(evaluator.evaluate(pattern.value), (value) => {
      this.context.setEnv(saved);
      return new StepCommand(value);
    });
  }

  /** The language's unit value (nil unless the language sets one). */
  public unit(): YuValue {
    return this.context.config.unit?.(this.context) ?? YuNil.getInstance();
  }

  /**
   * Runs a body. One that ends without `return` answers the unit value, unless
   * its equation names the expression it answers (`returnExpr`, as Haskell's
   * equations do), which is its last statement.
   */
  private evaluateSequence(
    seq: Sequence,
    ctx: RuntimeContext,
    evaluatorFactory: EvaluatorFactory,
    answersLast: boolean,
  ): ExecutionCommand {
    new EnvBuilderVisitor(ctx).hoistFunctions(seq.statements);
    const evaluator = evaluatorFactory(ctx);

    const evaluateNext = (
      index: number,
      lastResult: YuValue,
    ): ExecutionCommand => {
      if (index >= seq.statements.length)
        return new StepCommand(answersLast ? lastResult : this.unit());

      const stmt = seq.statements[index];
      if (stmt.is(Function)) return evaluateNext(index + 1, lastResult);

      return new BindCommand(evaluator.evaluate(stmt), (result) => {
        return evaluateNext(index + 1, result);
      });
    };

    return evaluateNext(0, YuNil.getInstance());
  }
}
