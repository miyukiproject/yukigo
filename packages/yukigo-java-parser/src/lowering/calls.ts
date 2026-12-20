/**
 * Method calls and `new`. A call on a class is a message to the class, which
 * runs its static method; a call with no receiver goes to `this`, or to the
 * class in a static context, as javac decides.
 */
import { New, Self, Super } from "yukigo-ast";
import type { Call, ConstructorCall, Expr, New as JavaNew, TypeRef } from "../parser/syntax.js";
import { loc, send, sym, withSignature } from "./builders.js";
import { substitute, type ConstructorInfo, type MethodInfo } from "./classTable.js";
import { JavaUnsupported, type LoweringContext } from "./context.js";
import { coerce, typed, type Typed } from "./conversions.js";
import { lowerExpr } from "./expression.js";
import { isAssertion, lowerAssertion } from "./assertions.js";
import { lowerLibraryCall } from "./library.js";
import { classOf } from "./names.js";
import { sameType, T, unbox } from "./types.js";

/**
 * The overload whose parameter types match the arguments best: exact matches
 * first, then the nearest declaration. Its signature goes on the call.
 */
export const pick = <O extends { params: TypeRef[] }>(candidates: O[], args: Typed[]): O | undefined => {
  const score = (m: O): number =>
    m.params.filter((p, i) => i < args.length && sameType(unbox(p), unbox(args[i].type))).length;
  return [...candidates].sort((a, b) => score(b) - score(a)).at(0);
};

/** The constructor of `className` that `new` or `this(...)`/`super(...)` with `args` runs. */
export const pickConstructor = (className: string, args: Typed[], ctx: LoweringContext): ConstructorInfo | undefined =>
  pick((ctx.table.get(className)?.constructors ?? []).filter((c) => c.params.length === args.length), args);

const lowerArgs = (args: Expr[], ctx: LoweringContext): Typed[] => args.map((a) => lowerExpr(a, ctx));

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
    const method = pick(ctx.methods(node.name, args.length), args);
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

export const lowerCall = (node: Call, ctx: LoweringContext): Typed => {
  const library = lowerLibraryCall(node, ctx);
  if (library !== undefined) {
    return library;
  }
  if (isAssertion(node, ctx)) {
    return lowerAssertion(node, ctx);
  }
  const args = lowerArgs(node.args, ctx);
  const receiver = receiverOf(node, ctx, args);
  const method = pick(ctx.table.methods(receiver.lookupIn, node.name, args.length), args);
  const returnType = method === undefined ? T.object : substitute(ctx.table, method.returnType, receiver.type, method.owner);
  return typed(withSignature(send(receiver.node, node.name, convertArgs(args, method), node.line), method?.signature), returnType);
};

export const lowerNew = (node: JavaNew, ctx: LoweringContext): Typed => {
  if (node.body !== undefined) {
    throw new JavaUnsupported("anonymous classes", node.line);
  }
  const args = lowerArgs(node.args, ctx);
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
