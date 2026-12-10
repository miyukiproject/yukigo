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
import { asNumber, asString, typed, type Typed } from "./conversions.js";
import { lowerExpr } from "./expression.js";
import { isArray, isNumeric, isString, T } from "./types.js";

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
 * `==` and `!=`: numbers (and chars) by value, other values by identity. The
 * core's `Same` compares strings by value, which Java does only for interned
 * strings, and arrays by contents, so arrays use an intrinsic.
 */
const identity = (op: string, left: Typed, right: Typed): Typed => {
  const same = sameness(left, right);
  return typed(op === "==" ? same : intrinsic("not", same), T.boolean);
};

const sameness = (left: Typed, right: Typed): Expression => {
  const [l, r] = isNumeric(left.type) && isNumeric(right.type) ? [asNumber(left), asNumber(right)] : [left.node, right.node];
  return isArray(left.type) || isArray(right.type) ? intrinsic("refEq", l, r) : new ComparisonOperation("Same", l, r);
};

const relational = (op: string, left: Typed, right: Typed): Typed =>
  typed(new ComparisonOperation(comparisons[op], asNumber(left), asNumber(right)), T.boolean);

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
