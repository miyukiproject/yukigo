/** Small constructors for the yukigo nodes lowering emits most. */
import {
  AssignOperation,
  BooleanPrimitive,
  FieldAccess as YuFieldAccess,
  Call,
  CharPrimitive,
  type Expression,
  NilPrimitive,
  NumberPrimitive,
  Send,
  Sequence,
  SourceLocation,
  type Statement,
  StringPrimitive,
  SymbolPrimitive,
} from "yukigo-ast";
import type { TypeRef } from "../parser/syntax.js";
import { defaultValueKind } from "./types.js";

export const sym = (name: string, line?: number): SymbolPrimitive => new SymbolPrimitive(name, loc(line));

export const loc = (line?: number): SourceLocation | undefined =>
  line === undefined ? undefined : new SourceLocation(line, 0);

export const num = (value: number): NumberPrimitive => new NumberPrimitive(value);

/** A literal of a Java numeric type, with its digits when it is past 2^53. */
export const typedNum = (value: number, type: string, text?: string): NumberPrimitive => {
  const real = type === "double" || type === "float";
  const big = !real && text !== undefined && !Number.isSafeInteger(value);
  return new NumberPrimitive(value, undefined, big ? { numericType: type, real, text } : { numericType: type, real });
};
export const str = (value: string): StringPrimitive => new StringPrimitive(value);
export const bool = (value: boolean): BooleanPrimitive => new BooleanPrimitive(value);
export const nil = (): NilPrimitive => new NilPrimitive(null);

export const seq = (statements: Statement[], line?: number): Sequence => new Sequence(statements, loc(line));

/** A block `{ }`, or a branch or loop body: it opens a scope, so its locals end with it. */
export const block = (statements: Statement[], line?: number): Sequence =>
  new Sequence(statements, loc(line), true);

/** A call to one of the package's intrinsics: native functions of the prelude named `#name`. */
export const intrinsic = (name: string, ...args: Expression[]): Call => new Call(sym(`#${name}`), args);

/** `target.name`, a field of any object (core D10). */
export const fieldOf = (target: Expression, name: string, line?: number): YuFieldAccess =>
  new YuFieldAccess(target, sym(name, line), loc(line));

/** `target.name = value`, answering the value. */
export const assignField = (target: Expression, name: string, value: Expression, line?: number): AssignOperation =>
  new AssignOperation("Assign", fieldOf(target, name, line), value, loc(line));

export const send = (receiver: Expression, selector: string, args: Expression[], line?: number): Send =>
  new Send(receiver, sym(selector, line), args, loc(line));

/** `node` calling the overload `signature` (J2). */
export const withSignature = <N extends { signature?: string }>(node: N, signature: string | undefined): N => {
  node.signature = signature;
  return node;
};

/** The value a field or array element of `type` starts with. */
export const defaultValue = (type: TypeRef): Expression => {
  const values = {
    zero: () => typedNum(0, type.name),
    false: () => bool(false),
    char: () => new CharPrimitive("\u0000"),
    null: () => nil(),
  };
  return values[defaultValueKind(type)]();
};
