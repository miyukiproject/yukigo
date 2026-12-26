/**
 * Lambdas and method references. A lambda is what javac's semantics say it
 * is: an instance of its target type, a functional interface, whose one
 * abstract method runs the lambda's body. So it lowers to an anonymous class
 * of that interface (lifted.ts), which captures the locals it reads. `this`
 * in a lambda is the enclosing instance, so it becomes `Outer.this`. A method
 * reference is the lambda it stands for.
 */
import type { Block, Expr, Lambda, MethodDecl, MethodRef, Param, Stmt, TypeRef } from "../parser/syntax.js";
import { type ClassTable, substitute } from "./classTable.js";
import { JavaUnsupported, type LoweringContext } from "./context.js";
import type { Typed } from "./conversions.js";
import { lowerExpr } from "./expression.js";
import { describeType } from "./types.js";

export type Functional = Lambda | MethodRef;

export const isFunctional = (expr: Expr): expr is Functional => expr.kind === "Lambda" || expr.kind === "MethodRef";

/** How many parameters a lambda takes; a method reference takes as many as its target needs. */
export const functionalArity = (expr: Functional): number | undefined => (expr.kind === "Lambda" ? expr.params.length : undefined);

export interface FunctionalMethod {
  name: string;
  params: TypeRef[];
  returnType: TypeRef;
}

const keyOf = (m: { name: string; params: TypeRef[] }): string => `${m.name}/${m.params.length}`;

/**
 * The one abstract method of `type`, if it is a functional interface, with
 * the type arguments of `type` put in for its type parameters.
 */
export const functionalMethod = (type: TypeRef, table: ClassTable): FunctionalMethod | undefined => {
  if (type.dims > 0 || table.get(type.name)?.isInterface !== true) {
    return undefined;
  }
  const methods = table.ancestors(type.name).flatMap((info) => info.methods.filter((m) => !m.isStatic));
  const implemented = new Set(methods.filter((m) => !m.isAbstract).map(keyOf));
  const abstract = [...new Map(methods.filter((m) => m.isAbstract && !implemented.has(keyOf(m))).map((m) => [keyOf(m), m])).values()];
  if (abstract.length !== 1) {
    return undefined;
  }
  const [method] = abstract;
  return {
    name: method.name,
    params: method.params.map((p) => substitute(table, p, type, method.owner)),
    returnType: substitute(table, method.returnType, type, method.owner),
  };
};

/** `this` written in a lambda's body, outside any class declared in it, as `Outer.this`. */
const enclosingThis = (node: unknown, outer: string): unknown => {
  if (Array.isArray(node)) {
    return node.map((child) => enclosingThis(child, outer));
  }
  return typeof node === "object" && node !== null ? enclosingThisIn(node as Record<string, unknown>, outer) : node;
};

const enclosingThisIn = (record: Record<string, unknown>, outer: string): unknown => {
  if (record.kind === "This" && record.qualifier === undefined) {
    return { ...record, qualifier: outer };
  }
  if (record.kind === "LocalClass") {
    return record;
  }
  const rewritten = Object.fromEntries(Object.entries(record).map(([key, value]) => [key, enclosingThis(value, outer)]));
  // An anonymous class's own members have their own `this`.
  return record.kind === "New" ? { ...rewritten, body: record.body } : rewritten;
};

const name = (text: string): Expr => ({ kind: "Name", name: text });

/** The lambda a method reference stands for, taking `arity` parameters. */
const lambdaOf = (ref: MethodRef, arity: number, ctx: LoweringContext): Lambda => {
  const params = Array.from({ length: arity }, (_, i) => `#ref${i}`);
  return { kind: "Lambda", params, body: referredCall(ref, params.map(name), ctx), line: ref.line };
};

/** What a method reference does with the arguments `args` its lambda takes. */
const referredCall = (ref: MethodRef, args: Expr[], ctx: LoweringContext): Expr => {
  const { target, line } = ref;
  if (ref.name === "new") {
    return constructorCall(ref, args);
  }
  const isClass = target.kind === "Name" && ctx.resolve(target.name).kind === "class";
  return isClass && !isStaticRef(ref, args.length, ctx)
    ? { kind: "Call", target: args[0], name: ref.name, args: args.slice(1), line }
    : { kind: "Call", target, name: ref.name, args, line };
};

/** `C::m` with `arity` arguments names a static method, or one that takes no receiver; else the first argument is the receiver. */
const isStaticRef = (ref: MethodRef, arity: number, ctx: LoweringContext): boolean =>
  arity === 0 || ref.target.kind !== "Name" || ctx.table.methods(ref.target.name, ref.name, arity).some((m) => m.isStatic);

const constructorCall = (ref: MethodRef, args: Expr[]): Expr => {
  if (ref.target.kind !== "Name") {
    throw new JavaUnsupported("constructor references to this type", ref.line);
  }
  return { kind: "New", type: { name: ref.target.name, args: [], dims: 0 }, args, line: ref.line };
};

const isVoid = (type: TypeRef): boolean => type.name === "void" && type.dims === 0;

/** A lambda's body as the statements of a method returning `returnType`. */
const statementsOf = (body: Expr | Block, returnType: TypeRef): Stmt[] => {
  if (body.kind === "Block") {
    return body.statements;
  }
  return [isVoid(returnType) ? { kind: "ExprStmt", expression: body } : { kind: "Return", expression: body }];
};

/** A lambda or method reference whose target type is `target`. */
export const lowerFunctional = (expr: Functional, target: TypeRef, ctx: LoweringContext): Typed => {
  const method = functionalMethod(target, ctx.table);
  if (method === undefined) {
    throw new JavaUnsupported(`lambdas and method references for ${describeType(target)}, which is not a functional interface`, expr.line);
  }
  const lambda = expr.kind === "Lambda" ? expr : lambdaOf(expr, method.params.length, ctx);
  if (lambda.params.length !== method.params.length) {
    throw new JavaUnsupported(`a lambda with ${lambda.params.length} parameters for ${describeType(target)}`, expr.line);
  }
  const params: Param[] = lambda.params.map((p, i) => ({ name: p, type: lambda.paramTypes?.at(i) ?? method.params[i], varargs: false }));
  const statements = statementsOf(lambda.body, method.returnType);
  const decl: MethodDecl = {
    kind: "Method",
    modifiers: [{ modifier: "public" }],
    returnType: method.returnType,
    name: method.name,
    params,
    body: { kind: "Block", statements: (ctx.isStatic ? statements : enclosingThis(statements, ctx.className)) as Stmt[], line: lambda.line },
    line: lambda.line,
  };
  return lowerExpr({ kind: "New", type: target, args: [], body: [decl], line: lambda.line }, ctx);
};
