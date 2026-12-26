/**
 * Binary operators. Their meaning comes from the static types of the
 * operands: `+` concatenates when either is a String, `==` compares values of
 * primitives and identities of objects, and chars compare by their code.
 */
import {
  ComparisonOperation,
  type ComparisonOperatorType,
  type Expression,
  LogicalBinaryOperation,
} from "yukigo-ast";
import type { Binary } from "../parser/syntax.js";
import { arithmetic, bitwise, isArithmetic, isBitwise } from "./arithmetic.js";
import { intrinsic } from "./builders.js";
import { JavaUnsupported, type LoweringContext } from "./context.js";
import { asNumber, asString, typed, type Typed, widen } from "./conversions.js";
import { lowerExpr } from "./expression.js";
import { isArray, isNumeric, isString, promote, T } from "./types.js";

const comparisons: Readonly<Record<string, ComparisonOperatorType>> = {
  "<": "LessThan",
  ">": "GreaterThan",
  "<=": "LessOrEqualThan",
  ">=": "GreaterOrEqualThan",
};

/** `+`: concatenation when either side is a String, else arithmetic. */
const plus = (left: Typed, right: Typed): Typed =>
  isString(left.type) || isString(right.type)
    ? typed(intrinsic("concat", asString(left), asString(right)), T.string)
    : arithmetic("+", left, right);

/**
 * `==` and `!=`: numbers (and chars) by value, in their promoted type, with
 * the core's `Equal`; other values by identity with `Same`, and arrays, which
 * `Same` compares by contents, with an intrinsic.
 */
const identity = (op: string, left: Typed, right: Typed): Typed => {
  const same = sameness(left, right);
  return typed(op === "==" ? same : intrinsic("not", same), T.boolean);
};

const sameness = (left: Typed, right: Typed): Expression => {
  if (isNumeric(left.type) && isNumeric(right.type)) {
    const type = promote(left.type, right.type);
    return new ComparisonOperation("Equal", widen(left, type), widen(right, type));
  }
  return isArray(left.type) || isArray(right.type) ? intrinsic("refEq", left.node, right.node) : new ComparisonOperation("Same", left.node, right.node);
};

const relational = (op: string, left: Typed, right: Typed): Typed => {
  const type = isNumeric(left.type) && isNumeric(right.type) ? promote(left.type, right.type) : undefined;
  const [l, r] = type === undefined ? [asNumber(left), asNumber(right)] : [widen(left, type), widen(right, type)];
  return typed(new ComparisonOperation(comparisons[op], l, r), T.boolean);
};

const logical = (op: string, left: Typed, right: Typed): Typed =>
  typed(new LogicalBinaryOperation(op === "&&" ? "And" : "Or", left.node, right.node), T.boolean);

type BinaryLowering = (op: string, left: Typed, right: Typed) => Typed;

const loweringFor = (op: string): BinaryLowering | undefined => {
  if (op === "+") {
    return (_, l, r) => plus(l, r);
  }
  const groups: Array<[(op: string) => boolean, BinaryLowering]> = [
    [isArithmetic, arithmetic],
    [isBitwise, bitwise],
    [(o) => o === "==" || o === "!=", identity],
    [(o) => Object.hasOwn(comparisons, o), relational],
    [(o) => o === "&&" || o === "||", logical],
  ];
  return groups.find(([matches]) => matches(op))?.[1];
};

export const lowerBinaryValues = (op: string, left: Typed, right: Typed, line?: number): Typed => {
  const lowering = loweringFor(op);
  if (lowering === undefined) {
    throw new JavaUnsupported(`operator ${op}`, line);
  }
  return lowering(op, left, right);
};

export const lowerBinary = (node: Binary, ctx: LoweringContext): Typed =>
  lowerBinaryValues(node.op, lowerExpr(node.left, ctx), lowerExpr(node.right, ctx), node.line);
