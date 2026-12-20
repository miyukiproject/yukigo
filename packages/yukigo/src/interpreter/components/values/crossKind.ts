/**
 * What happens between values of different kinds (values.md §3.4). Each value
 * class compares and adds only with its own kind; this is the one place that
 * decides the rest.
 */
import { UnsupportedOperation } from "../../errors.js";
import { YuChar, YuString, type YuValue } from "../../primitives/index.js";
import { raise } from "../../utils.js";
import { type ExecutionCommand, StepCommand } from "../kernel/commands.js";
import type { RuntimeContext } from "../RuntimeContext.js";

/** How the language writes a value: its `display` hook, else the value's own text. */
export const displayText = (value: YuValue, ctx: RuntimeContext): string => {
  const { display } = ctx.config;
  return display === undefined ? value.toString() : display(value, ctx);
};

const isText = (value: YuValue): boolean => value instanceof YuString || value instanceof YuChar;

const joined = (left: YuValue, right: YuValue, ctx: RuntimeContext): ExecutionCommand =>
  new StepCommand(new YuString(displayText(left, ctx) + displayText(right, ctx)));

/**
 * `+` with a string on one side and another kind on the other: by
 * `values.stringPlus`, the other side written with the language's `display`
 * and concatenated (`"concat"`, the default), or an error (`"error"`).
 * Undefined for any other pair, which each kind decides alone.
 */
export const plusAcrossKinds = (left: YuValue, right: YuValue, ctx: RuntimeContext): ExecutionCommand | undefined => {
  const oneString = left instanceof YuString || right instanceof YuString;
  if (!oneString || left.kind === right.kind) {
    return undefined;
  }
  return ctx.config.values?.stringPlus === "error"
    ? raise(new UnsupportedOperation(left instanceof YuString ? right : left, "plus"))
    : joined(left, right, ctx);
};

/**
 * Explicit string concatenation (`StringOperation("Concat")`): with a string
 * or a char on one side, the other is written with the language's `display`.
 */
export const concatText = (left: YuValue, right: YuValue, ctx: RuntimeContext): ExecutionCommand =>
  isText(left) || isText(right) ? joined(left, right, ctx) : raise(new UnsupportedOperation(left, "concat"));
