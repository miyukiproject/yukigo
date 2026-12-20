/**
 * Arithmetic with Java's semantics. The core has a single double, so the
 * operators whose meaning depends on the static type are intrinsics: integer
 * division and remainder (which also throw `ArithmeticException` on zero),
 * and `int` results, which wrap around on overflow.
 */
import {
  ArithmeticBinaryOperation,
  type ArithmeticBinaryOperator,
  ArithmeticUnaryOperation,
  BitwiseBinaryOperation,
  type BitwiseBinaryOperator,
  type Expression,
} from "yukigo-ast";
import type { TypeRef } from "../parser/syntax.js";
import { intrinsic } from "./builders.js";
import { asNumber, typed, type Typed } from "./conversions.js";
import { isBoolean, isIntegral, isNumeric, promote, T, unbox } from "./types.js";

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

/** The intrinsics `int` and `long` use instead of the core's operator. */
const integralIntrinsics: Readonly<Partial<Record<string, Readonly<Partial<Record<string, string>>>>>> = {
  int: { "*": "imul", "/": "idiv", "%": "irem" },
  long: { "/": "ldiv", "%": "lrem" },
};

export const isArithmetic = (op: string): boolean => Object.hasOwn(arithmeticOperators, op);
export const isBitwise = (op: string): boolean => Object.hasOwn(bitwiseOperators, op);

/** `int` results wrap to 32 bits; `+` and `-` of two ints stay exact in a double first. */
const wrapInt = (type: TypeRef, node: Expression): Expression =>
  type.name === "int" ? intrinsic("i32", node) : node;

/**
 * An operand whose static type lowering does not know (an erased generic, a
 * call it cannot resolve): the operation decides at run time, from the values.
 */
const dynamic = (op: string, left: Typed, right: Typed): Typed => {
  const names: Readonly<Record<string, string>> = { "/": "div", "%": "rem" };
  const [l, r] = [asNumber(left), asNumber(right)];
  const name = names[op] as string | undefined;
  return typed(name === undefined ? new ArithmeticBinaryOperation(arithmeticOperators[op], l, r) : intrinsic(name, l, r), T.object);
};

/** A numeric binary operation in the promoted type of its operands. */
export const arithmetic = (op: string, left: Typed, right: Typed): Typed => {
  if (!isNumeric(left.type) || !isNumeric(right.type)) {
    return dynamic(op, left, right);
  }
  const type = promote(left.type, right.type);
  const [l, r] = [asNumber(left), asNumber(right)];
  const name = integralIntrinsics[type.name]?.[op];
  if (name !== undefined) {
    return typed(intrinsic(name, l, r), type);
  }
  return typed(wrapInt(type, new ArithmeticBinaryOperation(arithmeticOperators[op], l, r)), type);
};

/** `&`, `|`, `^` and shifts: of booleans, evaluating both sides; of ints, in 32 bits as the core does. */
export const bitwise = (op: string, left: Typed, right: Typed): Typed => {
  if (isBoolean(left.type) && ["&", "|", "^"].includes(op)) {
    const names: Readonly<Record<string, string>> = { "&": "band", "|": "bor", "^": "bxor" };
    return typed(intrinsic(names[op], left.node, right.node), unbox(left.type));
  }
  const type = op.length > 1 ? unbox(left.type) : promote(left.type, right.type);
  return typed(new BitwiseBinaryOperation(bitwiseOperators[op], asNumber(left), asNumber(right)), isIntegral(type) ? type : promote(type, type));
};

/** `-x`: wraps for `int`, as `-Integer.MIN_VALUE` does. */
export const negate = (value: Typed): Typed => {
  const type = promote(value.type, value.type);
  return typed(wrapInt(type, new ArithmeticUnaryOperation("Negation", asNumber(value))), type);
};
