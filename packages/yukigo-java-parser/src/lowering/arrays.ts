/**
 * Arrays are the core's lists, created and accessed through intrinsics that
 * check bounds (`ArrayIndexOutOfBoundsException`) and change them in place.
 */
import { ListPrimitive } from "yukigo-ast";
import type { ArrayInit, Index, NewArray, TypeRef } from "../parser/syntax.js";
import { defaultValue, intrinsic, nil } from "./builders.js";
import type { LoweringContext } from "./context.js";
import { coerce, typed, type Typed } from "./conversions.js";
import { lowerExpr, lowerValue } from "./expression.js";
import { elementType, T, typeRef } from "./types.js";

export const lowerArrayInit = (node: ArrayInit, ctx: LoweringContext, type: TypeRef = typeRef("Object", 1)): Typed => {
  const element = elementType(type);
  const elements = node.elements.map((e) => lowerValue(e, ctx, element).node);
  return typed(new ListPrimitive(elements), type);
};

export const lowerNewArray = (node: NewArray, ctx: LoweringContext): Typed => {
  const type: TypeRef = { ...node.type, dims: node.sizes.length + node.extraDims };
  if (node.init !== undefined) {
    return lowerArrayInit(node.init, ctx, type);
  }
  const sizes = node.sizes.map((s) => coerce(lowerExpr(s, ctx), T.int));
  const initial = node.extraDims === 0 ? defaultValue(node.type) : nil();
  return typed(intrinsic("newArray", new ListPrimitive(sizes), initial), type);
};

export const lowerIndex = (node: Index, ctx: LoweringContext): Typed => {
  const array = lowerExpr(node.array, ctx);
  const index = coerce(lowerExpr(node.index, ctx), T.int);
  return typed(intrinsic("aget", array.node, index), elementType(array.type));
};
