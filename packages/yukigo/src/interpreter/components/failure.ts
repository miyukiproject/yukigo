import type { Failure } from "yukigo-ast";
import {
  BarrierCommand,
  BindCommand,
  type ExecutionCommand,
  RaiseSignal,
  type Signal,
  StepCommand,
} from "./kernel/commands.js";
import { YukigoKernel } from "./kernel/index.js";
import { PatternMatcher } from "./PatternMatcher.js";
import { exceptionValue } from "./evaluators/tryStatement.js";
import type { Evaluator } from "./evaluators/BaseEvaluator.js";
import { InterpreterError } from "../errors.js";
import type { YuValue } from "../primitives/YuValue.js";
import { YuBoolean } from "../primitives/scalars/YuBoolean.js";
import { YuNil } from "../primitives/scalars/YuNil.js";
import { YuString } from "../primitives/sequences/YuString.js";
import { RuntimeFunction } from "../primitives/entities/RuntimeFunction.js";
import { isTrue } from "../utils.js";

/** What running the code of a `Failure` did. */
interface Outcome {
  /** The error's text, if the code raised or the core failed. */
  text?: string;
  /** What a `catch` would see: the raised value, or the language's value for a core error. */
  value?: YuValue;
}

/** The verdict on a `Failure`: unset when it holds. */
export interface FailureVerdict {
  message: string;
  actual?: YuValue;
  expected?: YuValue;
}

const textOf = (raised: YuValue | InterpreterError): string =>
  raised instanceof InterpreterError ? raised.message : `[UncaughtException] ${String(raised)}`;

/**
 * Runs the code inside a barrier, as a `try` would: a raise is caught as a
 * value. A failure of the core that is not a raise is caught as text.
 */
const run = (interpreter: Evaluator, node: Failure): Outcome => {
  const ctx = interpreter.getContext();
  const startEnv = ctx.env;
  let outcome: Outcome = {};
  const catchRaise = (signal: Signal): ExecutionCommand | undefined => {
    if (!(signal instanceof RaiseSignal)) {
      return undefined;
    }
    ctx.setEnv(startEnv);
    outcome = { text: textOf(signal.exception), value: exceptionValue(signal.exception, ctx) };
    return new StepCommand(YuNil.getInstance());
  };
  try {
    new YukigoKernel(interpreter).run(new BarrierCommand(catchRaise, interpreter.evaluate(node.func)));
  } catch (error) {
    ctx.setEnv(startEnv);
    const text = (error as Error).message;
    outcome = { text, value: new YuString(text) };
  }
  return outcome;
};

/** Whether the raised value matches the expected pattern, if there is one. */
const matchesType = (interpreter: Evaluator, node: Failure, outcome: Outcome): ExecutionCommand =>
  node.pattern === undefined || outcome.value === undefined
    ? new StepCommand(new YuBoolean(outcome.text !== undefined))
    : node.pattern.accept(new PatternMatcher(outcome.value, [], interpreter.getContext()));

/** The text the error must contain; unset when any error will do. */
const expectedText = (expected: YuValue): string | undefined => {
  const anyError = expected instanceof RuntimeFunction || expected instanceof YuNil;
  const text = anyError ? "" : expected.toString();
  return text === "" || text.includes("anyException") ? undefined : text;
};

/** What a `Failure` is judged on. */
interface Judgement {
  node: Failure;
  outcome: Outcome;
  matched: boolean;
  expected: YuValue;
}

/** Why a `Failure` that was expected to hold does not. */
const whyNot = ({ node, outcome, matched }: Judgement, contains = ""): string => {
  if (outcome.text === undefined) {
    return "Expected code to fail, but it succeeded";
  }
  return matched
    ? `Expected error message to contain "${contains}", but got "${outcome.text}"`
    : `Expected code to raise ${String(node.pattern)}, but it raised "${outcome.text}"`;
};

/** Whether the code raised what was expected: a matching value whose text contains the message. */
const holds = ({ outcome, matched }: Judgement, contains: string | undefined): boolean =>
  matched && (contains === undefined || (outcome.text ?? "").includes(contains));

const verdictOf = (judgement: Judgement, negated: boolean): FailureVerdict | undefined => {
  const { outcome, expected } = judgement;
  const contains = expectedText(expected);
  if (holds(judgement, contains) !== negated) {
    return undefined;
  }
  const actual = outcome.text === undefined ? undefined : new YuString(outcome.text);
  const message = negated
    ? `Expected code NOT to fail, but it failed with "${outcome.text ?? ""}"`
    : whyNot(judgement, contains);
  return { message, actual, expected };
};

/**
 * Judges a `Failure`: the code must raise, the raised value must match the
 * pattern (if any) and the error's text must contain the message (unless
 * it is nil, empty or `anyException`). `then` gets the verdict, unset when
 * the assertion holds.
 */
export const judgeFailure = (
  interpreter: Evaluator,
  node: Failure,
  negated: boolean,
  then: (verdict: FailureVerdict | undefined) => ExecutionCommand,
): ExecutionCommand => {
  const outcome = run(interpreter, node);
  return new BindCommand(matchesType(interpreter, node, outcome), (matched) =>
    new BindCommand(interpreter.evaluate(node.message), (expected) =>
      then(verdictOf({ node, outcome, matched: isTrue(matched), expected }, negated)),
    ),
  );
};
