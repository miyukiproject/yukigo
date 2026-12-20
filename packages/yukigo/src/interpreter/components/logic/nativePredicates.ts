import type { NativeBody } from "yukigo-ast";
import {
  BacktrackCommand,
  BindCommand,
  ChoiceCommand,
  type ExecutionCommand,
  StepCommand,
} from "../kernel/commands.js";
import { LogicAnswer, LogicResult, YuNil, type YuValue } from "../../primitives/index.js";
import { error, isTrue, raise } from "../../utils.js";
import type { GoalCall } from "./LogicResolver.js";

const itemsOf = (value: YuValue): YuValue[] => (value.asSequence === undefined ? [] : [...value.asSequence]);

/** One solution of a native: each of its values unified with the argument at its place. */
const unifySolution = (call: GoalCall, solution: YuValue): ExecutionCommand => {
  const values = itemsOf(solution);
  const substs = new Map(call.baseSubst);
  const next = (index: number): ExecutionCommand => {
    if (index >= call.args.length) {
      return new StepCommand(new LogicResult([new LogicAnswer(true, substs)]));
    }
    const term = call.translator.primitiveToTerm(values[index]);
    return new BindCommand(call.args[index].unify(term, substs), (res) =>
      isTrue(res) ? next(index + 1) : new BacktrackCommand(),
    );
  };
  return next(0);
};

/**
 * A native predicate: the language's native, keyed by the body's name or
 * `name/arity`, gets the arguments as terms and answers the solutions, a
 * list of argument lists, each unified with the arguments in turn.
 */
export const solveNative = (call: GoalCall, name: string, body: NativeBody): ExecutionCommand => {
  const key = body.name ?? `${name}/${call.args.length}`;
  const native = call.ctx.config.nativeProviders.get(key);
  if (native === undefined) {
    return raise(error("Logic", `No native for the predicate ${key}`));
  }
  const args = call.args.map((arg) => arg.instantiate(call.baseSubst));
  return new BindCommand(native(YuNil.getInstance(), args, call.ctx), (answer) => {
    const choices = itemsOf(answer).map((solution) => unifySolution(call, solution));
    return choices.length === 0 ? new BacktrackCommand() : new ChoiceCommand(choices);
  });
};
