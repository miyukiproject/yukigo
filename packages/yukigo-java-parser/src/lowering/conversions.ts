/**
 * Java's conversions between static types, made explicit: chars become their
 * code when they take part in arithmetic, numbers become chars, doubles print
 * with their decimals, and so on. The core has one number type and represents
 * a char as a one-character string, so each conversion is an intrinsic.
 */
import type { Expression } from "yukigo-ast";
import { StringPrimitive } from "yukigo-ast";
import type { TypeRef } from "../parser/syntax.js";
import { intrinsic, str } from "./builders.js";
import {
  isChar,
  isFloating,
  isNumeric,
  isPrimitive,
  T,
  unbox,
} from "./types.js";

export interface Typed {
  node: Expression;
  type: TypeRef;
}

export const typed = (node: Expression, type: TypeRef): Typed => ({ node, type });

/** A numeric operand as a number: a char becomes its code. */
export const asNumber = (value: Typed): Expression =>
  isChar(value.type) ? intrinsic("c2i", value.node) : value.node;

/** The text `String.valueOf` gives for the value. */
export const asString = (value: Typed): Expression => {
  if (value.node instanceof StringPrimitive || (isChar(value.type) && isPrimitive(value.type))) {
    return value.node;
  }
  return isFloating(value.type) ? intrinsic("dstr", value.node) : intrinsic("str", value.node);
};

type Conversion = (node: Expression) => Expression;

const identity: Conversion = (node) => node;

/** Narrowing and widening primitive conversions, as a cast does them. */
const primitiveConversions: Readonly<Record<string, (from: TypeRef) => Conversion>> = {
  int: (from) => (isFloating(from) ? (n) => intrinsic("d2i", n) : narrowIntegral("i32", from, ["long"])),
  long: (from) => (isFloating(from) ? (n) => intrinsic("d2l", n) : fromChar(from)),
  short: (from) => (isFloating(from) ? (n) => intrinsic("i2s", intrinsic("d2i", n)) : narrowIntegral("i2s", from, ["int", "long"])),
  byte: (from) => (isFloating(from) ? (n) => intrinsic("i2b", intrinsic("d2i", n)) : narrowIntegral("i2b", from, ["int", "long", "short"])),
  char: (from) => (isChar(from) ? identity : (n) => intrinsic("i2c", isFloating(from) ? intrinsic("d2i", n) : n)),
  double: (from) => fromChar(from),
  float: (from) => fromChar(from),
  boolean: () => identity,
};

function fromChar(from: TypeRef): Conversion {
  return isChar(from) ? (n) => intrinsic("c2i", n) : identity;
}

/** To an integral type: wraps the values of the `wider` types, and takes a char's code. */
function narrowIntegral(name: string, from: TypeRef, wider: string[]): Conversion {
  if (isChar(from)) {
    return (n) => intrinsic(name, intrinsic("c2i", n));
  }
  return wider.includes(from.name) ? (n) => intrinsic(name, n) : identity;
}

/** A cast to a primitive type. */
export const castPrimitive = (value: Typed, target: TypeRef): Typed => {
  const conversion = primitiveConversions[target.name] as ((from: TypeRef) => Conversion) | undefined;
  const from = unbox(value.type);
  return typed(conversion === undefined ? value.node : conversion(from)(value.node), target);
};

/**
 * Assignment and method invocation conversion: what Java does implicitly when
 * a value meets a declared type. Only conversions that change the value need
 * code: a char stored as a number, and a number stored as a char.
 */
export const coerce = (value: Typed, target: TypeRef | undefined): Expression => {
  if (target === undefined || !isPrimitive(unbox(target)) || !isNumeric(unbox(value.type))) {
    return value.node;
  }
  const to = unbox(target);
  if (isChar(to) !== isChar(unbox(value.type))) {
    return castPrimitive(value, to).node;
  }
  return value.node;
};

export const stringOf = (text: string): Typed => typed(str(text), T.string);
