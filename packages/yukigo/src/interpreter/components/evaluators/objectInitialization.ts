import { NamedArgument, type ASTNode, type Expression } from "yukigo-ast";
import type { RuntimeObject, YuValue } from "../../primitives/index.js";
import {
  BindCommand,
  CatchCommand,
  type ExecutionCommand,
  RaiseCommand,
  StepCommand,
} from "../kernel/commands.js";
import type { InterpreterError } from "../../errors.js";
import type { RuntimeContext } from "../RuntimeContext.js";
import type { EvaluatorBase } from "./BaseEvaluator.js";

/**
 * One assignment performed while initializing an object: either a named
 * argument given at creation (`new Ave(energia = 10)`) or the initializer of a
 * field that was not given.
 */
export interface InitializationStep {
  field: string;
  expression: ASTNode;
  kind: "argument" | "initializer";
}

const isNamed = (arg: Expression): arg is NamedArgument =>
  arg instanceof NamedArgument || arg.constructor.name === "NamedArgument";

export const namedArguments = (args: readonly Expression[]): NamedArgument[] =>
  args.filter(isNamed);

/** The arguments of `new` that go to the constructor, in order. */
export const positionalArguments = (args: readonly Expression[]): Expression[] =>
  args.filter((arg) => !isNamed(arg));

/**
 * How every object is initialized (`new`, named and anonymous objects):
 * named arguments first, then, in declaration order, the initializers of the
 * fields that were not given as arguments.
 */
export const initializationSteps = (
  initializers: ReadonlyMap<string, ASTNode>,
  args: readonly NamedArgument[],
): InitializationStep[] => {
  const given = new Set(args.map((arg) => arg.identifier.value));
  const argumentSteps = args.map(
    (arg): InitializationStep => ({
      field: arg.identifier.value,
      expression: arg.expression,
      kind: "argument",
    }),
  );
  const initializerSteps = [...initializers.entries()]
    .filter(([field]) => !given.has(field))
    .map(
      ([field, expression]): InitializationStep => ({
        field,
        expression,
        kind: "initializer",
      }),
    );
  return [...argumentSteps, ...initializerSteps];
};

/**
 * Evaluates a field initializer of `target`. It sees `self` and the fields set
 * so far on top of the global environment, never the locals of whoever is
 * creating the object. The caller's environment is restored afterwards, also
 * when the initializer raises (a failing method call inside it leaves its own
 * frames pushed).
 */
const evaluateInitializer = (
  evaluator: EvaluatorBase,
  ctx: RuntimeContext,
  target: RuntimeObject,
  expr: ASTNode,
): ExecutionCommand => {
  const savedEnv = ctx.env;
  ctx.setEnv({ head: target.createInitializerScope(), tail: ctx.globalEnv() });
  const restoreAndRaise = (
    exception: YuValue | InterpreterError,
  ): ExecutionCommand => {
    ctx.setEnv(savedEnv);
    return new RaiseCommand(exception);
  };
  return new CatchCommand(
    restoreAndRaise,
    new BindCommand(evaluator.evaluate(expr), (value) => {
      ctx.setEnv(savedEnv);
      return new StepCommand(value);
    }),
  );
};

/** The command that computes the value of one step. */
export const evaluateStep = (
  evaluator: EvaluatorBase,
  ctx: RuntimeContext,
  target: RuntimeObject,
  step: InitializationStep,
): ExecutionCommand =>
  step.kind === "argument"
    ? evaluator.evaluate(step.expression)
    : evaluateInitializer(evaluator, ctx, target, step.expression);

/**
 * Initializes an object: evaluates the constructor's arguments, runs every
 * step in order, then the constructor that takes those arguments (see
 * `ObjectRuntime.runConstructor`), and answers the object. A failing step or
 * constructor aborts the initialization, as it does in the language being run.
 */
export const initializeObject = (
  evaluator: EvaluatorBase,
  ctx: RuntimeContext,
  target: RuntimeObject,
  steps: readonly InitializationStep[],
  constructorArgs: readonly Expression[] = [],
  signature?: string,
): ExecutionCommand => {
  const evaluateArgs = (index: number, values: YuValue[]): ExecutionCommand =>
    index >= constructorArgs.length
      ? run(0, values)
      : new BindCommand(evaluator.evaluate(constructorArgs[index]), (value) =>
          evaluateArgs(index + 1, [...values, value]),
        );
  const run = (index: number, args: YuValue[]): ExecutionCommand => {
    if (index >= steps.length) {
      return ctx.objRuntime.runConstructor(target, args, signature);
    }
    const step = steps[index];
    return new BindCommand(
      evaluateStep(evaluator, ctx, target, step),
      (value) => {
        target.setField(step.field, value);
        return run(index + 1, args);
      },
    );
  };
  return evaluateArgs(0, []);
};
