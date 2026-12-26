import {
  type ASTNode,
  type Catch,
  type Expression,
  Sequence,
  type Try,
} from "yukigo-ast";
import { YuString, type YuValue } from "../../primitives/index.js";
import { InterpreterError } from "../../errors.js";
import { isTrue } from "../../utils.js";
import type { Bindings } from "../../index.js";
import {
  BarrierCommand,
  BindCommand,
  type ExecutionCommand,
  RaiseSignal,
  type Signal,
  SignalCommand,
  StepCommand,
} from "../kernel/commands.js";
import { PatternMatcher } from "../PatternMatcher.js";
import type { RuntimeContext } from "../RuntimeContext.js";

/** Evaluates a node with the evaluator, and so the context, of the `try`. */
export type Evaluate = (node: ASTNode) => ExecutionCommand;

/**
 * Evaluates `node` only when the kernel reaches this command, so that the
 * barriers installed before it are in place.
 */
export class DeferredEval implements ExecutionCommand {
  readonly name = "DEFERRED_EVAL";
  constructor(
    private readonly evaluate: Evaluate,
    private readonly node: ASTNode,
  ) {}
  execute(): ExecutionCommand {
    return this.evaluate(this.node);
  }
  createTraceEntry(): void {
    return undefined;
  }
}

const isEmpty = (expr: Expression): boolean =>
  expr instanceof Sequence && expr.statements.length === 0;

/**
 * The value a `catch` receives: what the program raised, or, for an error of
 * the interpreter itself, what the language's `onInterpreterError` hook makes
 * of it (a string with the message when no hook does).
 */
export const exceptionValue = (
  raised: YuValue | InterpreterError,
  ctx: RuntimeContext,
): YuValue => {
  if (!(raised instanceof InterpreterError)) {
    return raised;
  }
  const mapped = ctx
    .dispatchHook("onInterpreterError", raised, ctx)
    .find((value: unknown) => value !== undefined && value !== null);
  return (mapped as YuValue | undefined) ?? new YuString(raised.description);
};

/**
 * Evaluates a `try`:
 * - the first `catch` whose pattern matches the exception handles it, and an
 *   exception no `catch` matches keeps propagating;
 * - `finally` runs on every exit: a value, an exception (caught or not) or a
 *   signal such as `return` going through.
 */
export function evaluateTry(
  node: Try,
  ctx: RuntimeContext,
  evaluate: Evaluate,
): ExecutionCommand {
  const deferred = (expr: ASTNode): ExecutionCommand =>
    new DeferredEval(evaluate, expr);
  const startEnv = ctx.env;
  const restore = (): void => {
    ctx.env = startEnv;
  };

  const runCatch = (clause: Catch, bindings: Bindings): ExecutionCommand => {
    ctx.pushEnv(new Map(bindings));
    return new BindCommand(deferred(clause.body), (result) => {
      restore();
      return new StepCommand(result);
    });
  };

  const tryCatches = (signal: Signal, exception: YuValue, index: number): ExecutionCommand => {
    const clause = node.catchExpr.at(index);
    if (clause === undefined) {
      return new SignalCommand(signal);
    }
    const pattern = clause.patterns.at(0);
    if (pattern === undefined) {
      return runCatch(clause, []);
    }
    const bindings: Bindings = [];
    return new BindCommand(
      pattern.accept(new PatternMatcher(exception, bindings, ctx)),
      (matched) =>
        isTrue(matched)
          ? runCatch(clause, bindings)
          : tryCatches(signal, exception, index + 1),
    );
  };

  const handleRaise = (signal: Signal): ExecutionCommand | undefined => {
    if (!(signal instanceof RaiseSignal)) {
      return undefined;
    }
    restore();
    return tryCatches(signal, exceptionValue(signal.exception, ctx), 0);
  };

  const guarded = new BarrierCommand(handleRaise, deferred(node.body));
  return isEmpty(node.finallyExpr)
    ? guarded
    : withFinally(guarded, deferred(node.finallyExpr), restore);
}

/** Runs `ensure` after `command`, however `command` ends. */
function withFinally(
  command: ExecutionCommand,
  ensure: ExecutionCommand,
  restore: () => void,
): ExecutionCommand {
  const thenFinally = (next: () => ExecutionCommand): ExecutionCommand => {
    restore();
    return new BindCommand(ensure, next);
  };
  const resignal = (signal: Signal): ExecutionCommand =>
    thenFinally(() => new SignalCommand(signal));
  return new BindCommand(new BarrierCommand(resignal, command), (result) =>
    thenFinally(() => new StepCommand(result)),
  );
}
