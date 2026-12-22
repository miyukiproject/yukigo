/**
 * Lowers a Java expression to a yukigo expression, together with its static
 * type. Each kind of expression has its own module.
 */
import type { Expr, TypeRef } from "../parser/syntax.js";
import { lowerArrayInit, lowerIndex, lowerNewArray } from "./arrays.js";
import { lowerAssign } from "./assign.js";
import { lowerCall, lowerConstructorCall, lowerNew } from "./calls.js";
import type { LoweringContext } from "./context.js";
import { coerce, type Typed } from "./conversions.js";
import { lowerClassLiteral, lowerLambda, lowerLiteral, lowerThis } from "./literals.js";
import { isFunctional, lowerFunctional } from "./lambdas.js";
import { lowerFieldAccess, lowerName } from "./names.js";
import { lowerBinary } from "./operators.js";
import { lowerCast, lowerConditional, lowerInstanceOf } from "./typeTests.js";
import { lowerIncrement, lowerUnary } from "./unary.js";

type Handlers = {
  [K in Expr["kind"]]: (expr: Extract<Expr, { kind: K }>, ctx: LoweringContext) => Typed;
};

// Built on first use: the handlers' modules import this one.
let table: Handlers | undefined;

const handlers = (): Handlers => ({
  Literal: lowerLiteral,
  Name: lowerName,
  This: lowerThis,
  FieldAccess: lowerFieldAccess,
  Call: lowerCall,
  ConstructorCall: lowerConstructorCall,
  New: lowerNew,
  NewArray: lowerNewArray,
  ArrayInit: lowerArrayInit,
  Index: lowerIndex,
  Unary: lowerUnary,
  PreIncrement: lowerIncrement,
  Postfix: lowerIncrement,
  Binary: lowerBinary,
  InstanceOf: lowerInstanceOf,
  Cast: lowerCast,
  Conditional: lowerConditional,
  Assign: lowerAssign,
  Lambda: lowerLambda,
  MethodRef: lowerLambda,
  ClassLiteral: lowerClassLiteral,
});

export const lowerExpr = (expr: Expr, ctx: LoweringContext): Typed => {
  table ??= handlers();
  const handler = table[expr.kind] as (e: Expr, c: LoweringContext) => Typed;
  return handler(expr, ctx);
};

/** An expression whose value meets a declared type, converted as Java does. */
export const lowerValue = (expr: Expr, ctx: LoweringContext, target: TypeRef | undefined): Typed => {
  const value = target === undefined ? lowerExpr(expr, ctx) : lowerTargeted(expr, ctx, target);
  return { node: coerce(value, target), type: target ?? value.type };
};

/** An expression lowered against the type it is meant to have: array initializers, lambdas and method references need it. */
const lowerTargeted = (expr: Expr, ctx: LoweringContext, target: TypeRef): Typed => {
  if (isFunctional(expr)) {
    return lowerFunctional(expr, target, ctx);
  }
  return expr.kind === "ArrayInit" ? lowerArrayInit(expr, ctx, target) : lowerExpr(expr, ctx);
};
