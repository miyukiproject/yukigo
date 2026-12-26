/**
 * Java's conversions between static types, made explicit: chars become their
 * code when they take part in arithmetic, numbers become chars, doubles print
 * with their decimals, and so on. Numbers carry their Java type, and a
 * conversion between numeric types, or between a number and a char, is a
 * `TypeCast` that the language's `values.cast` carries out.
 */
import type { Expression } from "yukigo-ast";
import { NumberPrimitive, SimpleType, StringPrimitive, TypeCast } from "yukigo-ast";
import type { TypeRef } from "../parser/syntax.js";
import { intrinsic, str, typedNum } from "./builders.js";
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

type Conversion = (node: Expression) => Expression;

/** A `TypeCast` to the primitive type `name`, which Java's `values.cast` carries out. */
const cast =
  (name: string): Conversion =>
  (node) =>
    new TypeCast(node, new SimpleType(name, []));

/** A numeric operand as a number: a char becomes its code. */
export const asNumber = (value: Typed): Expression =>
  isChar(value.type) ? cast("int")(value.node) : value.node;

/** The text `String.valueOf` gives for the value. */
export const asString = (value: Typed): Expression => {
  if (value.node instanceof StringPrimitive || (isChar(value.type) && isPrimitive(value.type))) {
    return value.node;
  }
  return isFloating(value.type) ? intrinsic("dstr", value.node) : intrinsic("str", value.node);
};


const identity: Conversion = (node) => node;

/** A number in the numeric type `name`: an integer literal is written in it directly. */
const inType =
  (name: string): Conversion =>
  (node) =>
    node instanceof NumberPrimitive && !node.real ? typedNum(node.value, name, node.text) : cast(name)(node);

/** From a floating type to an integral one: saturated to `int` or `long`, then narrowed, as Java does. */
const fromFloating = (target: string): Conversion =>
  target === "int" || target === "long" ? cast(target) : (n) => cast(target)(cast("int")(n));

const floatingTargets = new Set(["double", "float"]);

/** To a numeric type other than `char`: a char's code, a floating value truncated, any other number converted. */
const numericConversion =
  (target: string) =>
  (from: TypeRef): Conversion => {
    if (from.name === target) {
      return identity;
    }
    return isFloating(from) && !floatingTargets.has(target) ? fromFloating(target) : inType(target);
  };

/** Narrowing and widening primitive conversions, as a cast does them. */
const primitiveConversions: Readonly<Record<string, (from: TypeRef) => Conversion>> = {
  int: numericConversion("int"),
  long: numericConversion("long"),
  short: numericConversion("short"),
  byte: numericConversion("byte"),
  char: (from) => {
    if (isChar(from)) {
      return identity;
    }
    return isFloating(from) ? (n) => cast("char")(cast("int")(n)) : cast("char");
  },
  double: numericConversion("double"),
  float: numericConversion("float"),
  boolean: () => identity,
};

/** A cast to a primitive type. */
export const castPrimitive = (value: Typed, target: TypeRef): Typed => {
  const conversion = primitiveConversions[target.name] as ((from: TypeRef) => Conversion) | undefined;
  const from = unbox(value.type);
  return typed(conversion === undefined ? value.node : conversion(from)(value.node), target);
};

/**
 * Assignment and method invocation conversion: what Java does implicitly when
 * a value meets a declared type. A number becomes one of the declared type
 * (an `int` stored in a `long` is a `long`), and a char its code.
 */
export const coerce = (value: Typed, target: TypeRef | undefined): Expression => {
  if (target === undefined || !isPrimitive(unbox(target)) || !isNumeric(unbox(value.type))) {
    return value.node;
  }
  const to = unbox(target);
  return to.name === unbox(value.type).name ? value.node : castPrimitive(value, to).node;
};

/** An operand in the type its operation promotes to (binary numeric promotion). */
export const widen = (value: Typed, type: TypeRef): Expression =>
  unbox(value.type).name === type.name ? value.node : castPrimitive(value, type).node;

export const stringOf = (text: string): Typed => typed(str(text), T.string);
