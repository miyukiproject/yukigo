/**
 * Java's static types, as far as lowering needs them: the operators of the
 * language pick their meaning from them (integer or floating point division,
 * string concatenation, char arithmetic), as javac does.
 */
import type { TypeRef } from "../parser/syntax.js";

export const typeRef = (name: string, dims = 0, args: TypeRef[] = []): TypeRef => ({ name, args, dims });

export const T = {
  int: typeRef("int"),
  long: typeRef("long"),
  double: typeRef("double"),
  float: typeRef("float"),
  boolean: typeRef("boolean"),
  char: typeRef("char"),
  string: typeRef("String"),
  object: typeRef("Object"),
  void: typeRef("void"),
  null: typeRef("null"),
} as const;

const boxes: Readonly<Record<string, string>> = {
  Integer: "int",
  Long: "long",
  Double: "double",
  Float: "float",
  Character: "char",
  Boolean: "boolean",
  Short: "short",
  Byte: "byte",
};

const integralNames = new Set(["int", "long", "short", "byte"]);
const floatingNames = new Set(["double", "float"]);
const primitiveNames = new Set([...integralNames, ...floatingNames, "char", "boolean"]);

/** The primitive a boxed type stands for, so that `Integer` adds like `int`. */
export const unbox = (type: TypeRef): TypeRef =>
  type.dims === 0 && Object.hasOwn(boxes, type.name) ? typeRef(boxes[type.name]) : type;

const scalarName = (type: TypeRef): string | undefined => {
  const unboxed = unbox(type);
  return unboxed.dims === 0 ? unboxed.name : undefined;
};

export const isPrimitive = (type: TypeRef): boolean => type.dims === 0 && primitiveNames.has(type.name);
export const isArray = (type: TypeRef): boolean => type.dims > 0;
export const isString = (type: TypeRef): boolean => type.dims === 0 && type.name === "String";
export const isBoolean = (type: TypeRef): boolean => scalarName(type) === "boolean";
export const isChar = (type: TypeRef): boolean => scalarName(type) === "char";
export const isIntegral = (type: TypeRef): boolean => integralNames.has(scalarName(type) ?? "");
export const isFloating = (type: TypeRef): boolean => floatingNames.has(scalarName(type) ?? "");
/** Numeric in Java's sense: chars take part in arithmetic. */
export const isNumeric = (type: TypeRef): boolean => isIntegral(type) || isFloating(type) || isChar(type);

/** Binary numeric promotion: double, then float, then long, else int. */
export const promote = (left: TypeRef, right: TypeRef): TypeRef => {
  const names = [scalarName(left), scalarName(right)];
  const order = ["double", "float", "long"];
  const widest = order.find((name) => names.includes(name));
  return widest === undefined ? T.int : typeRef(widest);
};

/** Unary numeric promotion: chars, shorts and bytes become ints. */
export const promoteUnary = (type: TypeRef): TypeRef => promote(type, T.int);

export const elementType = (type: TypeRef): TypeRef => ({ ...type, dims: Math.max(0, type.dims - 1) });

export const sameType = (left: TypeRef, right: TypeRef): boolean =>
  left.name === right.name && left.dims === right.dims;

/** The value a field or array element starts with. */
export const defaultValueKind = (type: TypeRef): "zero" | "false" | "char" | "null" => {
  if (!isPrimitive(type)) {
    return "null";
  }
  if (isBoolean(type)) {
    return "false";
  }
  return isChar(type) ? "char" : "zero";
};

export const describeType = (type: TypeRef): string => `${type.name}${"[]".repeat(type.dims)}`;
