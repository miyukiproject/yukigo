import { CharPrimitive, Self } from "yukigo-ast";
import type { ClassLiteral, Lambda, Literal, This } from "../parser/syntax.js";
import { bool, loc, nil, str, typedNum } from "./builders.js";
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

export const lowerThis = (node: This, ctx: LoweringContext): Typed =>
  typed(new Self(loc(node.line)), typeRef(ctx.className));

/** `X.class` only means something as the first argument of `assertThrows`, which reads it there. */
export const lowerClassLiteral = (node: ClassLiteral): Typed => {
  throw new JavaUnsupported("class literals outside assertThrows", node.line);
};

/** Lambdas are out of the subset, except as the body of `assertThrows`. */
export const lowerLambda = (node: Lambda): Typed => {
  throw new JavaUnsupported("lambdas outside assertThrows", node.line);
};
