import {
  type Break,
  type Continue,
  type Expression,
  type For,
  type ForLoop,
  Generator,
  type Repeat,
  type Statement,
  type Switch,
  type SymbolPrimitive,
  type While,
  isPattern,
  type Pattern,
} from "yukigo-ast";
import { truthOf } from "../values/truthiness.js";
import { YuNil, YuNumber, type YuValue } from "../../primitives/index.js";
import type { YuSequence } from "../../primitives/capabilities.js";
import { LazyStepResult } from "../../primitives/entities/LazyList.js";
import { EqualityComparer } from "../EqualityComparer.js";
import { PatternMatcher } from "../PatternMatcher.js";
import type { Bindings } from "../../index.js";
import {
  BarrierCommand,
  BindCommand,
  BreakSignal,
  ContinueSignal,
  type ExecutionCommand,
  type Signal,
  SignalCommand,
  StepCommand,
} from "../kernel/commands.js";
import type { RuntimeContext } from "../RuntimeContext.js";
import { DeferredEval, type Evaluate } from "./tryStatement.js";
import { error, isTrue, raise } from "../../utils.js";

const nil = (): YuNil => YuNil.getInstance();

/** Whether a `break` or `continue` with `target` is for the statement labeled `label`. */
const targets = (target: string | undefined, label: SymbolPrimitive | undefined): boolean =>
  target === undefined || target === label?.value;

/** How a loop goes on after one run of its body. */
interface Iteration {
  /** The body ended, normally or by `continue`. */
  next(): ExecutionCommand;
  /** A `break` ended the loop with `value`. */
  exit(value: YuValue): ExecutionCommand;
}

/**
 * Runs one iteration of a loop's body behind a barrier that intercepts the
 * loop's `break` and `continue`, restoring the environment the iteration
 * started in. Other signals (`return`, exceptions) go on unwinding.
 */
const iterate = (
  ctx: RuntimeContext,
  label: SymbolPrimitive | undefined,
  body: ExecutionCommand,
  then: Iteration,
): ExecutionCommand => {
  const env = ctx.env;
  let broke: { value: YuValue } | undefined;
  const handler = (signal: Signal): ExecutionCommand | undefined => {
    if (signal instanceof BreakSignal && targets(signal.label, label)) {
      ctx.setEnv(env);
      broke = { value: signal.value };
      return new StepCommand(nil());
    }
    if (signal instanceof ContinueSignal && targets(signal.label, label)) {
      ctx.setEnv(env);
      return new StepCommand(nil());
    }
    return undefined;
  };
  return new BindCommand(new BarrierCommand(handler, body), () =>
    broke === undefined ? then.next() : then.exit(broke.value),
  );
};

/** Evaluates a loop condition, a boolean or what `values.truthy` reads as one, as in `If`. */
const condition = (
  { ctx, evaluate }: { ctx: RuntimeContext; evaluate: Evaluate },
  node: Expression,
  context: string,
  then: (holds: boolean) => ExecutionCommand,
): ExecutionCommand =>
  new BindCommand(evaluate(node), (value) => {
    const holds = truthOf(value, ctx);
    return holds === undefined
      ? raise(error(context, `Expected boolean in condition and got ${value.getType()}`))
      : then(holds);
  });

/** Defers evaluating `node` until the kernel runs it, behind the barriers installed before. */
const deferred =
  (evaluate: Evaluate) =>
  (node: Expression): ExecutionCommand =>
    new DeferredEval(evaluate, node);

export function evaluateWhile(node: While, ctx: RuntimeContext, evaluate: Evaluate): ExecutionCommand {
  const body = deferred(evaluate);
  const loop = (): ExecutionCommand =>
    condition({ ctx, evaluate }, node.condition, "While", (holds) =>
      holds
        ? iterate(ctx, node.label, body(node.body), { next: loop, exit: (v) => new StepCommand(v) })
        : new StepCommand(nil()),
    );
  return loop();
}

export function evaluateRepeat(node: Repeat, ctx: RuntimeContext, evaluate: Evaluate): ExecutionCommand {
  const body = deferred(evaluate);
  return new BindCommand(evaluate(node.count), (count) => {
    const times = count instanceof YuNumber ? count.value : NaN;
    if (!Number.isInteger(times) || times < 0) {
      return raise(error("Repeat", `Expected a non-negative integer count and got ${count.toString()}`));
    }
    const loop = (done: number): ExecutionCommand =>
      done >= times
        ? new StepCommand(nil())
        : iterate(ctx, node.label, body(node.body), {
            next: () => loop(done + 1),
            exit: (v) => new StepCommand(v),
          });
    return loop(0);
  });
}

/** A C-style loop. Its own scope holds what the initialization declares. */
export function evaluateForLoop(node: ForLoop, ctx: RuntimeContext, evaluate: Evaluate): ExecutionCommand {
  const body = deferred(evaluate);
  const outer = ctx.env;
  const leave = (value: YuValue): ExecutionCommand => {
    ctx.setEnv(outer);
    return new StepCommand(value);
  };
  const loop = (): ExecutionCommand =>
    condition({ ctx, evaluate }, node.condition, "ForLoop", (holds) =>
      holds
        ? iterate(ctx, node.label, body(node.body), {
            next: () => new BindCommand(evaluate(node.update), loop),
            exit: leave,
          })
        : leave(nil()),
    );
  ctx.pushEnv();
  return new BindCommand(evaluate(node.initialization), loop);
}

/**
 * Iterates its generators, nested in order, skipping where a guard is false.
 * Each iteration binds the generator's variable in a scope of its own, so a
 * closure created in the body keeps that iteration's value.
 */
export function evaluateFor(node: For, ctx: RuntimeContext, evaluate: Evaluate): ExecutionCommand {
  const body = deferred(evaluate);
  let exit: { value: YuValue } | undefined;

  const walk = (
    generator: Generator,
    sequence: YuSequence,
    index: number,
    done: () => ExecutionCommand,
  ): ExecutionCommand =>
    new BindCommand(sequence.step(), (step) => {
      if (exit !== undefined || !(step instanceof LazyStepResult)) {
        return done();
      }
      const env = ctx.env;
      ctx.pushEnv(new Map([[generator.variable.value, step.head]]));
      return level(index + 1, () => {
        ctx.setEnv(env);
        return step.tail === null || exit !== undefined
          ? done()
          : walk(generator, step.tail, index, done);
      });
    });

  const level = (index: number, done: () => ExecutionCommand): ExecutionCommand => {
    const statement: Statement | undefined = node.statements.at(index);
    if (statement === undefined) {
      return iterate(ctx, node.label, body(node.body), {
        next: done,
        exit: (value) => {
          exit = { value };
          return done();
        },
      });
    }
    if (statement instanceof Generator) {
      return new BindCommand(evaluate(statement.expression), (raw) =>
        new BindCommand(ctx.forceValue(raw), (value) => {
          const sequence = value.asSequence;
          return sequence === undefined
            ? raise(error("For", `Cannot iterate over ${value.getType()}`))
            : walk(statement, sequence, index, done);
        }),
      );
    }
    return condition({ ctx, evaluate }, statement, "For", (holds) =>
      holds ? level(index + 1, done) : done(),
    );
  };

  return level(0, () => new StepCommand(exit?.value ?? nil()));
}

/** Compares a switch's value with a case's, with the same rule as the `Equal` operator. */
const sameCase = (left: YuValue, right: YuValue, ctx: RuntimeContext): ExecutionCommand =>
  ctx.objRuntime.sendOperatorMessage("Equal", left, right) ??
  EqualityComparer.compare(left, right, ctx);

/**
 * A case whose condition is a pattern (Haskell's `case`): it runs when the
 * value matches, with the pattern's variables bound in its body.
 */
const matchPattern = (
  pattern: Pattern,
  value: YuValue,
  ctx: RuntimeContext,
  then: { matched(): ExecutionCommand; unmatched(): ExecutionCommand },
): ExecutionCommand => {
  const bindings: Bindings = [];
  return new BindCommand(pattern.accept(new PatternMatcher(value, bindings, ctx)), (matched) => {
    if (!isTrue(matched)) {
      return then.unmatched();
    }
    const env = ctx.env;
    ctx.pushEnv(new Map(bindings));
    return new BindCommand(then.matched(), (result) => {
      ctx.setEnv(env);
      return new StepCommand(result);
    });
  });
};

/**
 * Runs the first case whose value equals the switch's, or the default. With
 * fallthrough, it goes on with the next cases and the default until a `break`;
 * with no match it starts at the default. A `break` leaves the switch, and
 * `continue` reaches the enclosing loop.
 */
export function evaluateSwitch(node: Switch, ctx: RuntimeContext, evaluate: Evaluate): ExecutionCommand {
  const body = deferred(evaluate);
  const bodies = [...node.cases.map((c) => c.body), ...(node.defaultExpr ? [node.defaultExpr] : [])];

  const runFrom = (start: number): ExecutionCommand => {
    const last = node.fallthrough ? bodies.length : start + 1;
    const run = (index: number, result: YuValue): ExecutionCommand =>
      index >= last
        ? new StepCommand(result)
        : new BindCommand(body(bodies[index]), (value) => run(index + 1, value));
    const env = ctx.env;
    const handler = (signal: Signal): ExecutionCommand | undefined => {
      if (!(signal instanceof BreakSignal && targets(signal.label, node.label))) {
        return undefined;
      }
      ctx.setEnv(env);
      return new StepCommand(nil());
    };
    return new BarrierCommand(handler, run(start, nil()));
  };

  return new BindCommand(evaluate(node.value), (raw) =>
    new BindCommand(ctx.forceValue(raw), (value) => {
      const match = (index: number): ExecutionCommand => {
        const option = node.cases.at(index);
        if (option === undefined) {
          return node.defaultExpr ? runFrom(node.cases.length) : new StepCommand(nil());
        }
        if (isPattern(option.condition)) {
          return matchPattern(option.condition, value, ctx, {
            matched: () => runFrom(index),
            unmatched: () => match(index + 1),
          });
        }
        return new BindCommand(evaluate(option.condition), (rawCase) =>
          new BindCommand(ctx.forceValue(rawCase), (caseValue) =>
            new BindCommand(sameCase(value, caseValue, ctx), (equal) =>
              isTrue(equal) ? runFrom(index) : match(index + 1),
            ),
          ),
        );
      };
      return match(0);
    }),
  );
}

export function evaluateBreak(node: Break, evaluate: Evaluate): ExecutionCommand {
  const value = node.body ? evaluate(node.body) : new StepCommand(nil());
  return new BindCommand(value, (result) => new SignalCommand(new BreakSignal(result, node.label?.value)));
}

export function evaluateContinue(node: Continue): ExecutionCommand {
  return new SignalCommand(new ContinueSignal(node.label?.value));
}
