/** Statements, each lowered to the yukigo statements it stands for. */
import type { Sequence } from "yukigo-ast";
import {
  Break,
  Continue,
  For,
  ForLoop,
  If,
  Raise,
  Return,
  SimpleType,
  type Statement,
  Switch,
  type SymbolPrimitive,
  Variable,
  While,
} from "yukigo-ast";
import type { Block, Expr, LabeledStmt, LocalVar, ReturnStmt, Stmt, TypeRef } from "../parser/syntax.js";
import { block as blockOf, loc, nil, seq, sym } from "./builders.js";
import type { LoweringContext } from "./context.js";
import type { Typed } from "./conversions.js";
import { lowerDoWhile, lowerFor, lowerForEach, lowerSwitch, lowerTry, lowerWhile } from "./controlFlow.js";
import { lowerExpr, lowerValue } from "./expression.js";
import { describeType } from "./types.js";
import { lowerIncrement } from "./unary.js";
import { lowerLocalClass } from "./lifted.js";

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
  return [new Return(lowerValue(node.expression, ctx, ctx.returnType).node, loc(node.line))];
};

const jump = (node: Extract<Stmt, { kind: "Break" | "Continue" }>): Statement[] => {
  const label = node.label === undefined ? undefined : sym(node.label, node.line);
  return [node.kind === "Break" ? new Break(undefined, loc(node.line), label) : new Continue(undefined, loc(node.line), label)];
};

type Labelable = Statement & { label?: SymbolPrimitive };

const isLabelable = (node: Statement | undefined): node is Labelable =>
  node instanceof While || node instanceof ForLoop || node instanceof For || node instanceof Switch;

/**
 * A labeled statement: the label goes on the loop or `switch` it names, which
 * a `break` or `continue` with that label targets. A labeled `switch` stays a
 * `Switch`. A label on any other statement names nothing a jump can reach.
 */
const lowerLabeled = (node: LabeledStmt, ctx: LoweringContext): Statement[] => {
  const lowered = node.body.kind === "Switch" ? lowerSwitch(node.body, ctx, node.label) : lowerStatement(node.body, ctx);
  const target = lowered.at(-1);
  if (isLabelable(target)) {
    target.label = sym(node.label, node.line);
  }
  return lowered;
};

type StatementLowering = {
  [K in Stmt["kind"]]: (stmt: Extract<Stmt, { kind: K }>, ctx: LoweringContext) => Statement[];
};

const lowerings: StatementLowering = {
  Block: (s, ctx) => [lowerBlock(s, ctx)],
  LocalVar: lowerLocalVar,
  LocalClass: lowerLocalClass,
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
  Labeled: lowerLabeled,
  Empty: () => [],
};

export const lowerStatement = (stmt: Stmt, ctx: LoweringContext): Statement[] => {
  const lowering = lowerings[stmt.kind] as (s: Stmt, c: LoweringContext) => Statement[];
  return lowering(stmt, ctx);
};

export const lowerStatements = (stmts: Stmt[], ctx: LoweringContext): Statement[] =>
  stmts.flatMap((s) => lowerStatement(s, ctx));
