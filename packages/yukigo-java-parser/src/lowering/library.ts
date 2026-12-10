/**
 * Calls the prelude does not declare as methods: `System.out.println` prints
 * the text `String.valueOf` gives, which depends on the argument's static type.
 */
import type { Call, Expr, SuperRef } from "../parser/syntax.js";
import { intrinsic, send, str } from "./builders.js";
import type { LoweringContext } from "./context.js";
import { asString, typed, type Typed } from "./conversions.js";
import { lowerExpr } from "./expression.js";
import { T } from "./types.js";

type LibraryCall = (node: Call, ctx: LoweringContext) => Typed | undefined;

/** A receiver that is an expression, not `super`. */
const receiver = (target: Expr | SuperRef | undefined): Expr | undefined => (target?.kind === "Super" ? undefined : target);

const isGlobalName = (expr: Expr | undefined, name: string, ctx: LoweringContext): boolean =>
  expr?.kind === "Name" && expr.name === name && ctx.local(name) === undefined;

const isSystemOut = (node: Call, ctx: LoweringContext): boolean => {
  const target = receiver(node.target);
  return target?.kind === "FieldAccess" && target.name === "out" && isGlobalName(receiver(target.target), "System", ctx);
};

const textOf = (args: Expr[], ctx: LoweringContext): Typed["node"] => {
  const arg = args.at(0);
  return arg === undefined ? str("") : asString(lowerExpr(arg, ctx));
};

const printSelectors = new Set(["println", "print"]);

const print: LibraryCall = (node, ctx) =>
  printSelectors.has(node.name) && isSystemOut(node, ctx) ? typed(intrinsic(node.name, textOf(node.args, ctx)), T.void) : undefined;

const valueOf: LibraryCall = (node, ctx) =>
  node.name === "valueOf" && node.args.length === 1 && isGlobalName(receiver(node.target), "String", ctx)
    ? typed(textOf(node.args, ctx), T.string)
    : undefined;

/** `StringBuilder.append(x)`: Java picks the overload by `x`'s type; each appends `String.valueOf(x)`. */
const appendToBuilder: LibraryCall = (node, ctx) => {
  const target = node.name === "append" && node.args.length === 1 ? receiver(node.target) : undefined;
  if (target === undefined) {
    return undefined;
  }
  const builder = lowerExpr(target, ctx);
  return builder.type.name === "StringBuilder" ? typed(send(builder.node, "append", [textOf(node.args, ctx)], node.line), builder.type) : undefined;
};

const libraryCalls: readonly LibraryCall[] = [print, valueOf, appendToBuilder];

export const lowerLibraryCall = (node: Call, ctx: LoweringContext): Typed | undefined => {
  for (const call of libraryCalls) {
    const lowered = call(node, ctx);
    if (lowered !== undefined) {
      return lowered;
    }
  }
  return undefined;
};
