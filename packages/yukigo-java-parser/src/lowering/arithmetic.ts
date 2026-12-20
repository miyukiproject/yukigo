/**
 * Arithmetic with Java's semantics. Numbers carry their Java type: operands are widened to the promoted type, whose domain wraps `int`
 * and `long` results; `/` of integers is the core's `Quotient`, which raises
 * `DivisionByZero` (an `ArithmeticException`) on zero.
 */
import {
  ArithmeticBinaryOperation,
  type ArithmeticBinaryOperator,
  ArithmeticUnaryOperation,
  BitwiseBinaryOperation,
  type BitwiseBinaryOperator,
} from "yukigo-ast";
import { intrinsic } from "./builders.js";
import { asNumber, typed, type Typed, widen } from "./conversions.js";
import { isBoolean, isIntegral, isNumeric, promote, promoteUnary, T, unbox } from "./types.js";

const arithmeticOperators: Readonly<Record<string, ArithmeticBinaryOperator>> = {
  "+": "Plus",
  "-": "Minus",
  "*": "Multiply",
  "/": "Divide",
  "%": "Remainder",
};

const bitwiseOperators: Readonly<Record<string, BitwiseBinaryOperator>> = {
  "&": "BitwiseAnd",
  "|": "BitwiseOr",
  "^": "BitwiseXor",
  "<<": "BitwiseLeftShift",
  ">>": "BitwiseRightShift",
  ">>>": "BitwiseUnsignedRightShift",
};

export const isArithmetic = (op: string): boolean => Object.hasOwn(arithmeticOperators, op);
export const isBitwise = (op: string): boolean => Object.hasOwn(bitwiseOperators, op);

/**
 * An operand whose static type lowering does not know (an erased generic, a
 * call it cannot resolve): the values carry their types, so the operation
 * decides at run time; `/` divides integers as integers with `#div`.
 */
const dynamic = (op: string, left: Typed, right: Typed): Typed => {
  const [l, r] = [asNumber(left), asNumber(right)];
  return typed(op === "/" ? intrinsic("div", l, r) : new ArithmeticBinaryOperation(arithmeticOperators[op], l, r), T.object);
};

/** A numeric binary operation in the promoted type of its operands. */
export const arithmetic = (op: string, left: Typed, right: Typed): Typed => {
  if (!isNumeric(left.type) || !isNumeric(right.type)) {
    return dynamic(op, left, right);
  }
  const type = promote(left.type, right.type);
  const operator = op === "/" && isIntegral(type) ? "Quotient" : arithmeticOperators[op];
  return typed(new ArithmeticBinaryOperation(operator, widen(left, type), widen(right, type)), type);
};

/** `&`, `|`, `^` and shifts: of booleans, evaluating both sides; of integers, at their width. */
export const bitwise = (op: string, left: Typed, right: Typed): Typed => {
  if (isBoolean(left.type) && ["&", "|", "^"].includes(op)) {
    return typed(new BitwiseBinaryOperation(bitwiseOperators[op], left.node, right.node), unbox(left.type));
  }
  // A shift has its left operand's promoted type, and the count is read in it.
  const type = op.length > 1 ? promoteUnary(left.type) : promote(left.type, right.type);
  return typed(new BitwiseBinaryOperation(bitwiseOperators[op], widen(left, type), widen(right, type)), type);
};

/** `-x`, in the promoted type: wraps for `int`, as `-Integer.MIN_VALUE` does. */
export const negate = (value: Typed): Typed => {
  const type = promoteUnary(value.type);
  return typed(new ArithmeticUnaryOperation("Negation", widen(value, type)), type);
};
