/**
 * Constructors. Each Java constructor body becomes a method `<init:C>` of its
 * class, overloaded by arity, and the class gets an `ObjectConstructor` per
 * arity that sends it. `super(args)` sends the superclass's `<init:P>`, and
 * `this(args)` the class's own: the core's `ObjectConstructor` can call its
 * parent's constructor but not a sibling of its own class. An explicit
 * constructor without either calls `super()`, as javac inserts it.
 */
import { Method, ObjectConstructor, Self, type Statement } from "yukigo-ast";
import type { ConstructorCall, ConstructorDecl, Initializer, Stmt } from "../parser/syntax.js";
import { loc, send, seq, sym } from "./builders.js";
import { initSelector, type LoweringContext } from "./context.js";
import { lowerExpr } from "./expression.js";
import { equation, patternsOf } from "./members.js";
import { lowerBlock, lowerStatements } from "./statements.js";

const explicitCall = (body: Stmt[]): ConstructorCall | undefined => {
  const first = body.at(0);
  return first?.kind === "ExprStmt" && first.expression.kind === "ConstructorCall" ? first.expression : undefined;
};

/** The call a constructor starts with: `this(...)`, `super(...)` or the implicit `super()`. */
const chainCall = (call: ConstructorCall | undefined, ctx: LoweringContext): Statement[] => {
  const target = chainTarget(call, ctx);
  if (target === undefined || !ctx.table.has(target)) {
    return [];
  }
  const line = call?.line;
  const args = call === undefined ? [] : call.args.map((a) => lowerExpr(a, ctx).node);
  return [send(new Self(loc(line)), initSelector(target), args, line)];
};

/** The class whose `<init>` a constructor chains to: its own for `this(...)`, else the superclass. */
const chainTarget = (call: ConstructorCall | undefined, ctx: LoweringContext): string | undefined =>
  call?.isSuper === false ? ctx.className : ctx.table.get(ctx.className)?.superclass;

/** Instance initializer blocks run after `super(...)`, not after `this(...)`, which runs them itself. */
const initializers = (call: ConstructorCall | undefined, blocks: Initializer[], ctx: LoweringContext): Statement[] =>
  call?.isSuper === false ? [] : blocks.map((b) => lowerBlock(b.body, ctx));

const initMethod = (decl: ConstructorDecl, blocks: Initializer[], ctx: LoweringContext): Method => {
  const member = ctx.forMember(false);
  return member.scoped(() => {
    const patterns = patternsOf(decl.params, member);
    const call = explicitCall(decl.body.statements);
    const rest = call === undefined ? decl.body.statements : decl.body.statements.slice(1);
    const body = seq([...chainCall(call, member), ...initializers(call, blocks, member), ...lowerStatements(rest, member)]);
    return new Method(sym(initSelector(ctx.className), decl.line), [equation(patterns, body, decl.line)], loc(decl.line));
  });
};

const objectConstructor = (decl: ConstructorDecl, ctx: LoweringContext): ObjectConstructor => {
  const member = ctx.forMember(false);
  return member.scoped(() => {
    const patterns = patternsOf(decl.params, member);
    const forward = send(new Self(), initSelector(ctx.className), decl.params.map((p) => sym(p.name)));
    return new ObjectConstructor([equation(patterns, seq([forward]), decl.line)], sym(ctx.className), loc(decl.line));
  });
};

/** The constructors a class declares, or the default one Java gives a class that declares none. */
export const lowerConstructors = (declared: ConstructorDecl[], blocks: Initializer[], ctx: LoweringContext): Statement[] => {
  const constructors: ConstructorDecl[] =
    declared.length > 0
      ? declared
      : [{ kind: "Constructor", modifiers: [], name: ctx.className, params: [], body: { kind: "Block", statements: [] } }];
  return constructors.flatMap((c) => [initMethod(c, blocks, ctx), objectConstructor(c, ctx)]);
};
