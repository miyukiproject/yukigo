import { CharPrimitive, Self } from "yukigo-ast";
import type { ClassLiteral, Lambda, Literal, MethodRef, This } from "../parser/syntax.js";
import { bool, intrinsic, loc, nil, str, typedNum } from "./builders.js";
import { JavaUnsupported, type LoweringContext } from "./context.js";
import { typed, type Typed } from "./conversions.js";
import { T, typeRef } from "./types.js";

export const lowerLiteral = (literal: Literal): Typed => {
  const { value } = literal;
  if (typeof value === "number") {
    return typed(typedNum(value, literal.type, literal.text), typeRef(literal.type));
  }
  if (typeof value === "boolean") {
    return typed(bool(value), T.boolean);
  }
  if (value === null) {
    return typed(nil(), T.null);
  }
  return literal.type === "char" ? typed(new CharPrimitive(value, loc(literal.line)), T.char) : typed(str(value), T.string);
};

/** `this`, or `Outer.this`: the instance of `Outer` that this one, or an instance it belongs to, belongs to. */
export const lowerThis = (node: This, ctx: LoweringContext): Typed =>
  node.qualifier === undefined || node.qualifier === ctx.className
    ? typed(new Self(loc(node.line)), typeRef(ctx.className))
    : typed(intrinsic("outer", new Self(loc(node.line)), str(node.qualifier)), typeRef(node.qualifier));

/** `X.class` only means something as the first argument of `assertThrows`, which reads it there. */
export const lowerClassLiteral = (node: ClassLiteral): Typed => {
  throw new JavaUnsupported("class literals outside assertThrows", node.line);
};

/** A lambda or method reference needs a target type (lambdas.ts): where none is known, it is out of the subset. */
export const lowerLambda = (node: Lambda | MethodRef): Typed => {
  throw new JavaUnsupported("lambdas and method references where no target type is known", node.line);
};
