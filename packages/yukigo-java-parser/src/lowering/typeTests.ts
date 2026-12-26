/** `instanceof`, casts and the conditional operator. */
import { If, SimpleType, TypeCast } from "yukigo-ast";
import type { Cast, Conditional, InstanceOf } from "../parser/syntax.js";
import { intrinsic, str } from "./builders.js";
import type { LoweringContext } from "./context.js";
import { asNumber, castPrimitive, typed, type Typed } from "./conversions.js";
import { lowerExpr } from "./expression.js";
import { describeType, isNumeric, isPrimitive, promote, sameType, T, unbox } from "./types.js";

/** Checked against the runtime class, its superclasses and interfaces, by an intrinsic. */
export const lowerInstanceOf = (node: InstanceOf, ctx: LoweringContext): Typed =>
  typed(intrinsic("instanceOf", lowerExpr(node.expression, ctx).node, str(describeType(node.type))), T.boolean);

/** A primitive cast converts the value; a reference cast checks it (`ClassCastException`), both in `values.cast`. */
export const lowerCast = (node: Cast, ctx: LoweringContext): Typed => {
  const value = lowerExpr(node.expression, ctx);
  if (isPrimitive(node.type)) {
    return castPrimitive(value, node.type);
  }
  return typed(new TypeCast(value.node, new SimpleType(describeType(node.type), [])), node.type);
};

/** `c ? a : b`: numeric branches are promoted to a common type. */
export const lowerConditional = (node: Conditional, ctx: LoweringContext): Typed => {
  const condition = lowerExpr(node.condition, ctx);
  const [then, otherwise] = [lowerExpr(node.then, ctx), lowerExpr(node.else, ctx)];
  const numeric = isNumeric(then.type) && isNumeric(otherwise.type) && !sameType(unbox(then.type), unbox(otherwise.type));
  if (numeric) {
    const type = promote(then.type, otherwise.type);
    return typed(new If(condition.node, asNumber(then), asNumber(otherwise)), type);
  }
  return typed(new If(condition.node, then.node, otherwise.node), then.type.name === "null" ? otherwise.type : then.type);
};
