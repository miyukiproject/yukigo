/**
 * Numbers built by the evaluator for the language: literals
 * of their type, and numbers made without a context turned into the language's.
 */
import type { NumberPrimitive } from "yukigo-ast";
import { YuNumber, type YuValue } from "../../primitives/index.js";
import type { RuntimeContext } from "../RuntimeContext.js";
import type { NumericDomain, Raw } from "./domains.js";
import type { NumericTypes } from "./numericTypes.js";

/** An integer literal past 2^53, from its digits; any other literal, from its value. */
const literalRaw = (node: NumberPrimitive): Raw => {
  const { text } = node;
  const digits = !node.real && text !== undefined && /^-?\d+$/.test(text);
  return digits && !Number.isSafeInteger(node.value) ? BigInt(text) : node.value;
};

const literalDomain = (node: NumberPrimitive, numbers: NumericTypes): NumericDomain => {
  if (node.numericType !== undefined) {
    return numbers.get(node.numericType);
  }
  return node.real ? numbers.real : numbers.integer;
};

/** A literal of the type it names, else of the language's integer or real literal type. */
export const literalNumber = (node: NumberPrimitive, ctx: RuntimeContext): YuNumber =>
  new YuNumber(literalRaw(node), literalDomain(node, ctx.numbers));

/** A number made without a context (a size, a native's result), as a literal of the language; any other value as it is. */
export const adopt = (value: YuValue, ctx: RuntimeContext): YuValue =>
  value instanceof YuNumber && value.domain.types !== ctx.numbers ? ctx.number(value.raw) : value;
