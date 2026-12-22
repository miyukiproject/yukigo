/**
 * Method calls and `new`. A call on a class is a message to the class, which
 * runs its static method; a call with no receiver goes to `this`, or to the
 * class in a static context, as javac decides.
 */
import { ListPrimitive, New, Self, Super } from "yukigo-ast";
import type { Call, ConstructorCall, Expr, New as JavaNew, TypeRef } from "../parser/syntax.js";
import { intrinsic, loc, nil, send, str, sym, withSignature } from "./builders.js";
import { substitute, type ClassTable, type ConstructorInfo, type MethodInfo } from "./classTable.js";
import { JavaUnsupported, type LoweringContext } from "./context.js";
import { coerce, typed, type Typed } from "./conversions.js";
import { lowerExpr } from "./expression.js";
import { isAssertion, lowerAssertion } from "./assertions.js";
import { lowerLibraryCall } from "./library.js";
import { functionalArity, functionalMethod, isFunctional, lowerFunctional } from "./lambdas.js";
import { capturedArgs, lowerAnonymous } from "./lifted.js";
import { classOf } from "./names.js";
import { isNumeric, isPrimitive, sameType, T, unbox } from "./types.js";

/**
 * How well an argument of type `arg` fits a parameter of type `param`: the
 * same type best, then a subtype or a wider number, then a reference type
 * that any object fits (`Object`, or a type the table does not know, such as
 * a type parameter), else not at all.
 */
const fit = (param: TypeRef, arg: TypeRef, table: ClassTable | undefined): number => {
  if (arg.name.startsWith(FUNCTIONAL)) {
    return Number(fitsFunctional(param, arg, table)) * 2;
  }
  return fitBoxed(unbox(param), unbox(arg), table);
};

const fitBoxed = (p: TypeRef, a: TypeRef, table: ClassTable | undefined): number => {
  if (sameType(p, a)) {
    return 3;
  }
  if (isSubtypeOf(a, p, table) || bothNumeric(p, a)) {
    return 2;
  }
  return takesAnyObject(p, table) ? 1 : 0;
};

const bothNumeric = (p: TypeRef, a: TypeRef): boolean => isNumeric(p) && isNumeric(a);

const isSubtypeOf = (a: TypeRef, p: TypeRef, table: ClassTable | undefined): boolean =>
  p.dims + a.dims === 0 && table?.isSubtype(a.name, p.name) === true;

/** `Object`, or a type the table does not know, such as a type parameter. */
const takesAnyObject = (p: TypeRef, table: ClassTable | undefined): boolean =>
  !isPrimitive(p) && (p.name === "Object" || table?.has(p.name) === false);

/**
 * The overload whose parameter types fit the arguments best, the nearest
 * declaration on a tie. Its signature goes on the call.
 */
export const pick = <O extends { params: TypeRef[] }>(candidates: O[], args: Typed[], table?: ClassTable): O | undefined => {
  const score = (m: O): number => m.params.reduce((total, p, i) => total + (i < args.length ? fit(p, args[i].type, table) : 0), 0);
  return [...candidates].sort((a, b) => score(b) - score(a)).at(0);
};

/** The constructor of `className` that `new` or `this(...)`/`super(...)` with `args` runs. */
export const pickConstructor = (className: string, args: Typed[], ctx: LoweringContext): ConstructorInfo | undefined =>
  pick((ctx.table.get(className)?.constructors ?? []).filter((c) => c.params.length === args.length), args, ctx.table);

/**
 * The type a lambda or method reference argument has until the overload is
 * chosen: it fits a parameter whose type is a functional interface taking as
 * many parameters, and is lowered against that type afterwards.
 */
const FUNCTIONAL = "#functional/";

const fitsFunctional = (param: TypeRef, arg: TypeRef, table: ClassTable | undefined): boolean => {
  const method = table === undefined ? undefined : functionalMethod(param, table);
  const arity = arg.name.slice(FUNCTIONAL.length);
  return method !== undefined && (arity === "*" || Number(arity) === method.params.length);
};

const lowerArgs = (args: Expr[], ctx: LoweringContext): Typed[] =>
  args.map((a) => (isFunctional(a) ? typed(nil(), { name: `${FUNCTIONAL}${functionalArity(a) ?? "*"}`, args: [], dims: 0 }) : lowerExpr(a, ctx)));

/** The arguments with each lambda and method reference lowered against its parameter's type, once the overload is chosen. */
const withFunctionalArgs = (exprs: Expr[], args: Typed[], params: TypeRef[] | undefined, ctx: LoweringContext): Typed[] =>
  args.map((arg, i) => {
    const expr = exprs[i];
    if (!isFunctional(expr)) {
      return arg;
    }
    const target = params?.at(i);
    return target === undefined ? lowerExpr(expr, ctx) : lowerFunctional(expr, target, ctx);
  });

const convertArgs = (args: Typed[], method: MethodInfo | undefined): Array<ReturnType<typeof coerce>> =>
  args.map((arg, i) => coerce(arg, method?.params.at(i)));

interface Receiver {
  node: Typed["node"];
  /** The class whose methods are looked up. */
  lookupIn: string;
  /** The receiver's static type, for the type arguments of a generic class. */
  type: Typed["type"];
}

/** Who receives a call written with no receiver. */
const implicitReceiver = (node: Call, ctx: LoweringContext, method: MethodInfo | undefined): Receiver["node"] => {
  if (method?.isStatic === true) {
    return ctx.classReference(method.owner, node.line);
  }
  return ctx.isStatic ? sym(ctx.className, node.line) : new Self(loc(node.line));
};

const receiverOf = (node: Call, ctx: LoweringContext, args: Typed[]): Receiver => {
  const own = { lookupIn: ctx.className, type: T.object };
  if (node.target === undefined) {
    const method = pick(ctx.methods(node.name, args.length), args, ctx.table);
    return { ...own, node: implicitReceiver(node, ctx, method) };
  }
  if (node.target.kind === "Super") {
    return { ...own, node: new Super([], loc(node.line)) };
  }
  const target = lowerExpr(node.target, ctx);
  const owner = classOf(target.type);
  return owner === undefined
    ? { node: target.node, lookupIn: target.type.name, type: target.type }
    : { node: ctx.classReference(owner, node.line), lookupIn: owner, type: target.type };
};

export const lowerCall = (node: Call, ctx: LoweringContext): Typed =>
  lowerLibraryCall(node, ctx) ?? lowerSpecialCall(node, ctx) ?? lowerMethodCall(node, ctx);

/** An assertion, or `I.super.m()`. */
const lowerSpecialCall = (node: Call, ctx: LoweringContext): Typed | undefined => {
  if (isAssertion(node, ctx)) {
    return lowerAssertion(node, ctx);
  }
  const { target } = node;
  return target?.kind === "Super" && target.qualifier !== undefined ? lowerInterfaceSuper(node, target.qualifier, ctx) : undefined;
};

const lowerMethodCall = (node: Call, ctx: LoweringContext): Typed => {
  const pending = lowerArgs(node.args, ctx);
  const receiver = receiverOf(node, ctx, pending);
  const method = pick(ctx.table.methods(receiver.lookupIn, node.name, pending.length), pending, ctx.table);
  const params = method?.params.map((p) => substitute(ctx.table, p, receiver.type, method.owner));
  const args = withFunctionalArgs(node.args, pending, params, ctx);
  const returnType = method === undefined ? T.object : substitute(ctx.table, method.returnType, receiver.type, method.owner);
  return typed(withSignature(send(receiver.node, node.name, convertArgs(args, method), node.line), method?.signature), returnType);
};

/** `I.super.m(args)`: the default method `m` of interface `I`, run on `this`. */
const lowerInterfaceSuper = (node: Call, holder: string, ctx: LoweringContext): Typed => {
  const pending = lowerArgs(node.args, ctx);
  const method = pick(ctx.table.methods(holder, node.name, pending.length), pending, ctx.table);
  const args = convertArgs(withFunctionalArgs(node.args, pending, method?.params, ctx), method);
  const call = intrinsic("invokeIn", new Self(loc(node.line)), str(holder), str(node.name), new ListPrimitive(args, loc(node.line)));
  return typed(call, method?.returnType ?? T.object);
};

export const lowerNew = (node: JavaNew, ctx: LoweringContext): Typed => {
  // A local class takes the locals it captures first
  const captured = node.body === undefined ? capturedArgs(node.type.name, ctx, node.line) : [];
  const pending = lowerArgs(node.args, ctx);
  const chosen = pickConstructor(node.type.name, [...captured, ...pending], ctx);
  const ownParams = chosen?.params.slice(captured.length).map((p) => substitute(ctx.table, p, node.type, node.type.name));
  const own = withFunctionalArgs(node.args, pending, ownParams, ctx);
  if (node.body !== undefined) {
    return lowerAnonymous({ ...node, body: node.body }, own, ctx);
  }
  const args = [...captured, ...own];
  const constructor = pickConstructor(node.type.name, args, ctx);
  const values = args.map((a, i) => coerce(a, constructor?.params.at(i)));
  const created = withSignature(new New(sym(node.type.name, node.line), values, loc(node.line)), constructor?.signature);
  created.qualifier = ctx.newQualifier(node.type.name, node.line);
  return typed(created, node.type);
};

/** `this(...)` and `super(...)` are lowered by the constructor that starts with them. */
export const lowerConstructorCall = (node: ConstructorCall): Typed => {
  throw new JavaUnsupported("this(...) or super(...) outside the first statement of a constructor", node.line);
};
