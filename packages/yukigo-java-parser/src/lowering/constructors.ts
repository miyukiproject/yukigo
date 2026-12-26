/**
 * Constructors. Each Java constructor body becomes a method `<init:C>` of its
 * class, overloaded by arity, and the class gets an `ObjectConstructor` per
 * arity that sends it. `super(args)` sends the superclass's `<init:P>`, and
 * `this(args)` the class's own: the core's `ObjectConstructor` can call its
 * parent's constructor but not a sibling of its own class. An explicit
 * constructor without either calls `super()`, as javac inserts it.
 */
import { Method, ObjectConstructor, Self, type Statement } from "yukigo-ast";
import type { ConstructorCall, ConstructorDecl, Member, Stmt } from "../parser/syntax.js";
import { loc, send, seq, sym, withSignature } from "./builders.js";
import { initSelector, type LoweringContext } from "./context.js";
import { lowerExpr } from "./expression.js";
import { pickConstructor } from "./calls.js";
import { signatureOf } from "./classTable.js";
import { coerce, type Typed } from "./conversions.js";
import { equation, instanceInitialization, patternsOf } from "./members.js";
import { lowerStatements } from "./statements.js";

/** The `this(...)` or `super(...)` a constructor's body starts with, if written. */
export const explicitCall = (body: Stmt[]): ConstructorCall | undefined => {
  const first = body.at(0);
  return first?.kind === "ExprStmt" && first.expression.kind === "ConstructorCall" ? first.expression : undefined;
};

/** The call a constructor starts with: `this(...)`, `super(...)` or the implicit `super()`. */
const chainCall = (call: ConstructorCall | undefined, ctx: LoweringContext): Statement[] => {
  const target = chainTarget(call, ctx);
  if (target === undefined || !ctx.table.has(target)) {
    return [];
  }
  const args = call === undefined ? [] : call.args.map((a) => lowerExpr(a, ctx));
  return [chainSend(target, args, ctx, call?.line)];
};

/** The send of `target`'s `<init>` overload that takes `args`, each converted to its parameter's type. */
const chainSend = (target: string, args: Typed[], ctx: LoweringContext, line?: number): Statement => {
  const constructor = pickConstructor(target, args, ctx);
  const values = args.map((a, i) => coerce(a, constructor?.params.at(i)));
  return withSignature(send(new Self(loc(line)), initSelector(target), values, line), constructor?.signature);
};

/** The signature of a constructor's overload (J2). */
const signatureOfConstructor = (decl: ConstructorDecl, ctx: LoweringContext): string =>
  signatureOf(decl.params, ctx.table.get(ctx.className)?.typeParams ?? []);

/** The class whose `<init>` a constructor chains to: its own for `this(...)`, else the superclass. */
const chainTarget = (call: ConstructorCall | undefined, ctx: LoweringContext): string | undefined =>
  call?.isSuper === false ? ctx.className : ctx.table.get(ctx.className)?.superclass;

/** The private method that initializes the instance fields and runs the instance blocks (J3). */
const fieldsSelector = (className: string): string => `<fields:${className}>`;

/**
 * Field initializers and instance blocks run after `super(...)`, not after
 * `this(...)`, whose constructor runs them itself. They run in a method of
 * their own, where no constructor parameter hides a field.
 */
const initializers = (call: ConstructorCall | undefined, hasFields: boolean, ctx: LoweringContext): Statement[] =>
  call?.isSuper === false || !hasFields ? [] : [send(new Self(), fieldsSelector(ctx.className), [])];

const initMethod = (decl: ConstructorDecl, hasFields: boolean, ctx: LoweringContext): Method => {
  const member = ctx.forMember(false);
  return member.scoped(() => {
    const patterns = patternsOf(decl.params, member);
    const call = explicitCall(decl.body.statements);
    const rest = call === undefined ? decl.body.statements : decl.body.statements.slice(1);
    const body = seq([...chainCall(call, member), ...initializers(call, hasFields, member), ...lowerStatements(rest, member)]);
    const signature = signatureOfConstructor(decl, ctx);
    return new Method(sym(initSelector(ctx.className), decl.line), [equation(patterns, body, decl.line)], loc(decl.line), false, false, undefined, signature);
  });
};

const objectConstructor = (decl: ConstructorDecl, ctx: LoweringContext): ObjectConstructor => {
  const member = ctx.forMember(false);
  return member.scoped(() => {
    const patterns = patternsOf(decl.params, member);
    const signature = signatureOfConstructor(decl, ctx);
    const forward = withSignature(send(new Self(), initSelector(ctx.className), decl.params.map((p) => sym(p.name))), signature);
    return new ObjectConstructor([equation(patterns, seq([forward]), decl.line)], sym(ctx.className), loc(decl.line), signature);
  });
};

/**
 * The constructors a class declares, or the default one Java gives a class
 * that declares none, and the method that initializes its instance fields.
 */
export const lowerConstructors = (declared: ConstructorDecl[], members: Member[], ctx: LoweringContext): Statement[] => {
  const constructors: ConstructorDecl[] =
    declared.length > 0
      ? declared
      : [{ kind: "Constructor", modifiers: [], name: ctx.className, params: [], body: { kind: "Block", statements: [] } }];
  const initialization = instanceInitialization(members, ctx);
  const hasFields = initialization.length > 0;
  const fields = hasFields
    ? [new Method(sym(fieldsSelector(ctx.className)), [equation([], seq(initialization))], undefined, false, false, "private")]
    : [];
  return [...fields, ...constructors.flatMap((c) => [initMethod(c, hasFields, ctx), objectConstructor(c, ctx)])];
};
