/** Statements, each lowered to the yukigo statements it stands for. */
import type { Sequence } from "yukigo-ast";
import {
  Break,
  Continue,
  If,
  Raise,
  Return,
  SimpleType,
  type Statement,
  Variable,
} from "yukigo-ast";
import type { Block, Expr, LocalVar, ReturnStmt, Stmt, TypeRef } from "../parser/syntax.js";
import { block as blockOf, loc, nil, seq, sym } from "./builders.js";
import { JavaUnsupported, type LoweringContext } from "./context.js";
import { coerce, type Typed } from "./conversions.js";
import { lowerDoWhile, lowerFor, lowerForEach, lowerSwitch, lowerTry, lowerWhile } from "./controlFlow.js";
import { lowerExpr, lowerValue } from "./expression.js";
import { describeType } from "./types.js";
import { lowerIncrement } from "./unary.js";

export const lowerBlock = (block: Block, ctx: LoweringContext): Sequence =>
  ctx.scoped(() => blockOf(lowerStatements(block.statements, ctx), block.line));

/** A statement as a single node: a branch or a loop body. */
export const lowerBody = (stmt: Stmt, ctx: LoweringContext): Sequence =>
  stmt.kind === "Block" ? lowerBlock(stmt, ctx) : ctx.scoped(() => blockOf(lowerStatement(stmt, ctx), stmt.line));

/** An expression used as a statement: `x++` needs no old value there. */
export const lowerStatementExpression = (expr: Expr, ctx: LoweringContext): Statement =>
  expr.kind === "Postfix" ? lowerIncrement(expr, ctx, true).node : lowerExpr(expr, ctx).node;

/** `var` takes the type of its initializer. */
const lowerLocalVar = (node: LocalVar, ctx: LoweringContext): Statement[] =>
  node.declarators.map((d) => {
    const declared = { ...node.type, dims: node.type.dims + d.dims };
    const value = d.init === undefined ? undefined : initialValue(d.init, declared, ctx);
    const type = value?.type ?? declared;
    ctx.declare(d.name, type);
    return new Variable(sym(d.name, node.line), value === undefined ? nil() : value.node, new SimpleType(describeType(type), []), loc(node.line));
  });

/** A local's initializer: converted to its declared type, or giving `var` its type. */
const initialValue = (init: Expr, declared: TypeRef, ctx: LoweringContext): Typed =>
  lowerValue(init, ctx, declared.name === "var" ? undefined : declared);

const lowerReturn = (node: ReturnStmt, ctx: LoweringContext): Statement[] => {
  if (node.expression === undefined) {
    return [new Return(undefined, loc(node.line))];
  }
  return [new Return(coerce(lowerExpr(node.expression, ctx), ctx.returnType), loc(node.line))];
};

const jump = (node: Extract<Stmt, { kind: "Break" | "Continue" }>): Statement[] => {
  if (node.label !== undefined) {
    throw new JavaUnsupported(`labeled ${node.kind.toLowerCase()}`, node.line);
  }
  return [node.kind === "Break" ? new Break(undefined, loc(node.line)) : new Continue(undefined, loc(node.line))];
};

type StatementLowering = {
  [K in Stmt["kind"]]: (stmt: Extract<Stmt, { kind: K }>, ctx: LoweringContext) => Statement[];
};

const lowerings: StatementLowering = {
  Block: (s, ctx) => [lowerBlock(s, ctx)],
  LocalVar: lowerLocalVar,
  LocalClass: (s) => {
    throw new JavaUnsupported("local classes", s.line);
  },
  ExprStmt: (s, ctx) => [lowerStatementExpression(s.expression, ctx)],
  If: (s, ctx) => [
    new If(lowerExpr(s.condition, ctx).node, lowerBody(s.then, ctx), s.else === undefined ? seq([]) : lowerBody(s.else, ctx), loc(s.line)),
  ],
  While: (s, ctx) => [lowerWhile(s, ctx)],
  DoWhile: lowerDoWhile,
  For: (s, ctx) => [lowerFor(s, ctx)],
  ForEach: (s, ctx) => [lowerForEach(s, ctx)],
  Return: lowerReturn,
  Break: jump,
  Continue: jump,
  Throw: (s, ctx) => [new Raise(lowerExpr(s.expression, ctx).node, loc(s.line))],
  Try: (s, ctx) => [lowerTry(s, ctx)],
  Switch: lowerSwitch,
  Labeled: (s, ctx) => lowerStatement(s.body, ctx),
  Empty: () => [],
};

export const lowerStatement = (stmt: Stmt, ctx: LoweringContext): Statement[] => {
  const lowering = lowerings[stmt.kind] as (s: Stmt, c: LoweringContext) => Statement[];
  return lowering(stmt, ctx);
};

export const lowerStatements = (stmts: Stmt[], ctx: LoweringContext): Statement[] =>
  stmts.flatMap((s) => lowerStatement(s, ctx));
