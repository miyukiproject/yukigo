/** The expressions of the Java syntax tree (see `syntax.ts`). */
import type { Block, Located, Member, TypeRef } from "./syntax.js";

export type LiteralType = "int" | "long" | "double" | "float" | "boolean" | "char" | "String" | "null";

export interface Literal extends Located {
  kind: "Literal";
  type: LiteralType;
  value: number | string | boolean | null;
  /** An integer literal's exact digits, for `long`s past 2^53. */
  text?: string;
}
export interface Name extends Located {
  kind: "Name";
  name: string;
}
export interface This extends Located {
  kind: "This";
  /** `Outer.this`: the enclosing instance of class `Outer`. */
  qualifier?: string;
}
export interface SuperRef extends Located {
  kind: "Super";
  /** `I.super.m()`: the default method of interface `I`. */
  qualifier?: string;
}
export interface FieldAccess extends Located {
  kind: "FieldAccess";
  target: Expr | SuperRef;
  name: string;
}
export interface Call extends Located {
  kind: "Call";
  target?: Expr | SuperRef;
  name: string;
  args: Expr[];
}
export interface ConstructorCall extends Located {
  kind: "ConstructorCall";
  isSuper: boolean;
  args: Expr[];
}
export interface New extends Located {
  kind: "New";
  type: TypeRef;
  args: Expr[];
  body?: Member[];
}
export interface NewArray extends Located {
  kind: "NewArray";
  type: TypeRef;
  sizes: Expr[];
  extraDims: number;
  init?: ArrayInit;
}
export interface ArrayInit extends Located {
  kind: "ArrayInit";
  elements: Expr[];
}
export interface Index extends Located {
  kind: "Index";
  array: Expr;
  index: Expr;
}
export interface Unary extends Located {
  kind: "Unary";
  op: "+" | "-" | "!" | "~";
  expression: Expr;
}
export interface Increment extends Located {
  kind: "PreIncrement" | "Postfix";
  op: "++" | "--";
  expression: Expr;
}
export interface Binary extends Located {
  kind: "Binary";
  op: string;
  left: Expr;
  right: Expr;
}
export interface InstanceOf extends Located {
  kind: "InstanceOf";
  expression: Expr;
  type: TypeRef;
}
export interface Cast extends Located {
  kind: "Cast";
  type: TypeRef;
  expression: Expr;
}
export interface Conditional extends Located {
  kind: "Conditional";
  condition: Expr;
  then: Expr;
  else: Expr;
}
export interface Assign extends Located {
  kind: "Assign";
  op: string;
  target: Expr;
  value: Expr;
}
export interface Lambda extends Located {
  kind: "Lambda";
  params: string[];
  /** The parameters' types, when written: `(int a, int b) -> a + b`. */
  paramTypes?: TypeRef[];
  body: Expr | Block;
}
/** `C::m`, `x::m`, `this::m` or `C::new`. */
export interface MethodRef extends Located {
  kind: "MethodRef";
  target: Expr;
  name: string;
}
export interface ClassLiteral extends Located {
  kind: "ClassLiteral";
  type: TypeRef;
}

export type Expr =
  | Literal
  | Name
  | This
  | FieldAccess
  | Call
  | ConstructorCall
  | New
  | NewArray
  | ArrayInit
  | Index
  | Unary
  | Increment
  | Binary
  | InstanceOf
  | Cast
  | Conditional
  | Assign
  | Lambda
  | MethodRef
  | ClassLiteral;
