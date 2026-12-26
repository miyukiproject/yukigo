/** Assignments, simple and compound. A compound one narrows back to the place's type, as Java does. */
import { Sequence } from "yukigo-ast";
import type { Assign } from "../parser/syntax.js";
import type { LoweringContext } from "./context.js";
import { castPrimitive, coerce, typed, type Typed } from "./conversions.js";
import { lowerExpr, lowerValue } from "./expression.js";
import { lowerBinaryValues } from "./operators.js";
import { placeOf } from "./places.js";
import { isPrimitive, unbox } from "./types.js";

/** `x op= v` is `x = (T) (x op v)`, with `x` evaluated once. */
const compound = (op: string, read: Typed, value: Typed, line?: number): Typed => {
  const result = lowerBinaryValues(op, read, value, line);
  return isPrimitive(unbox(read.type)) ? castPrimitive(result, unbox(read.type)) : typed(coerce(result, read.type), read.type);
};

export const lowerAssign = (node: Assign, ctx: LoweringContext): Typed => {
  const place = placeOf(node.target, ctx);
  const value =
    node.op === "="
      ? lowerValue(node.value, ctx, place.read.type)
      : compound(node.op.slice(0, -1), place.read, lowerExpr(node.value, ctx), node.line);
  const write = place.write(value.node);
  return typed(place.setup.length === 0 ? write : new Sequence([...place.setup, write]), place.read.type);
};
