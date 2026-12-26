/**
 * Places a value can be stored in: a variable, a field or an array element.
 * Compound assignments and increments read a place and write it back, so a
 * receiver or an index with side effects is evaluated once, into a temporary.
 */
import { Assignment, type Expression, FieldAccess as YuFieldAccess, Self, type Statement, SymbolPrimitive, Variable } from "yukigo-ast";
import type { Expr, FieldAccess, Index, Name } from "../parser/syntax.js";
import { assignField, fieldOf, intrinsic, loc, sym } from "./builders.js";
import { JavaUnsupported, type LoweringContext } from "./context.js";
import { typed, type Typed } from "./conversions.js";
import { lowerExpr } from "./expression.js";
import { classOf, lowerFieldAccess, lowerName } from "./names.js";
import { elementType } from "./types.js";

export interface Place {
  /** Statements that evaluate the receiver and index once, before reading or writing. */
  setup: Statement[];
  read: Typed;
  write(value: Expression): Expression;
}

const assignTo = (name: string, line?: number) => (value: Expression): Expression =>
  new Assignment(sym(name, line), value, loc(line));

/** An expression evaluated once: simple ones as they are, the rest into a temporary. */
const once = (value: Typed, ctx: LoweringContext, setup: Statement[]): Typed => {
  if (value.node instanceof Self || value.node instanceof SymbolPrimitive) {
    return value;
  }
  const name = ctx.fresh("t");
  setup.push(new Variable(sym(name), value.node));
  return typed(sym(name), value.type);
};

const namePlace = (node: Name, ctx: LoweringContext): Place => {
  const read = lowerName(node, ctx);
  return { setup: [], read, write: staticWrite(read) ?? assignTo(node.name, node.line) };
};

/** A receiver that needs no temporary: a name, or a field of one (`C.count`, `Outer.Inner.count`). */
const isPlainReceiver = (node: Expression): boolean =>
  node instanceof SymbolPrimitive || (node instanceof YuFieldAccess && isPlainReceiver(node.receiver));

/**
 * The assignment of a place read as a field of a plain receiver, as a static
 * field is (`C.count`), or undefined for any other place.
 */
const staticWrite = (read: Typed): ((value: Expression) => Expression) | undefined => {
  const { node } = read;
  return node instanceof YuFieldAccess && isPlainReceiver(node.receiver)
    ? (value) => assignField(node.receiver, node.name.value, value, node.name.loc?.line)
    : undefined;
};

/** The write of a place that needs no setup: a field of a plain receiver, or a variable. */
const directWrite = (read: Typed, line?: number): ((value: Expression) => Expression) | undefined =>
  staticWrite(read) ?? (read.node instanceof SymbolPrimitive ? assignTo(read.node.value, line) : undefined);

const fieldPlace = (node: FieldAccess, ctx: LoweringContext): Place => {
  const read = lowerFieldAccess(node, ctx);
  const isOwn = node.target.kind === "This" || node.target.kind === "Super";
  const write = directWrite(read, node.line);
  if (write !== undefined) {
    return { setup: [], read, write };
  }
  const setup: Statement[] = [];
  const target = isOwn ? typed(new Self(loc(node.line)), read.type) : once(lowerExpr(node.target as Expr, ctx), ctx, setup);
  if (classOf(target.type) !== undefined) {
    throw new JavaUnsupported(`assignment to ${node.name}`, node.line);
  }
  return {
    setup,
    read: typed(fieldOf(target.node, node.name, node.line), read.type),
    write: (value) => assignField(target.node, node.name, value, node.line),
  };
};

const indexPlace = (node: Index, ctx: LoweringContext): Place => {
  const setup: Statement[] = [];
  const array = once(lowerExpr(node.array, ctx), ctx, setup);
  const index = once(lowerExpr(node.index, ctx), ctx, setup);
  return {
    setup,
    read: typed(intrinsic("aget", array.node, index.node), elementType(array.type)),
    write: (value) => intrinsic("aset", array.node, index.node, value),
  };
};

export const placeOf = (target: Expr, ctx: LoweringContext): Place => {
  if (target.kind === "Name") {
    return namePlace(target, ctx);
  }
  if (target.kind === "FieldAccess") {
    return fieldPlace(target, ctx);
  }
  if (target.kind === "Index") {
    return indexPlace(target, ctx);
  }
  throw new JavaUnsupported(`assignment to ${target.kind}`, target.line);
};
