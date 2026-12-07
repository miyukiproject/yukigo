/** Forms for objects, classes and messages. */
import {
  Attribute,
  Class,
  Method,
  NamedArgument,
  New,
  NilPrimitive,
  Object as ObjectNode,
  Send,
  type SymbolPrimitive,
} from "yukigo-ast";
import type { SExpr } from "../reader.js";
import { checkArity, fail, type Form, optional, symbol } from "../syntax.js";
import { equation } from "./core.js";

const EXTENDS = ":extends";

const isExtends = (expr: SExpr | undefined): boolean =>
  expr?.kind === "symbol" && expr.name === EXTENDS;

/** Splits `[:extends Super] members...` into the superclass and the members. */
const superclassAndMembers = (
  rest: SExpr[],
): [SymbolPrimitive | undefined, SExpr[]] => {
  if (!isExtends(rest[0])) {
    return [undefined, rest];
  }
  if (rest.length < 2) {
    return fail(`Expected a superclass after '${EXTENDS}'`, rest[0]);
  }
  return [symbol(rest[1], "a superclass name"), rest.slice(2)];
};

export const OBJECT_FORMS: Record<string, Form> = {
  object: (args, form, ctx) => {
    checkArity(args, form, 1, Infinity);
    const identifier = symbol(args[0], "an object name");
    return new ObjectNode(identifier, ctx.sequence(args.slice(1)));
  },
  class: (args, form, ctx) => {
    checkArity(args, form, 1, Infinity);
    const identifier = symbol(args[0], "a class name");
    const [extendsSymbol, members] = superclassAndMembers(args.slice(1));
    return new Class({ identifier, extendsSymbol, expression: ctx.sequence(members) });
  },
  field: (args, form, ctx) => {
    checkArity(args, form, 1, 2);
    const value = optional(args, 1, ctx, () => new NilPrimitive(null));
    return new Attribute(symbol(args[0], "a field name"), value);
  },
  "const-field": (args, form, ctx) => {
    checkArity(args, form, 1, 2);
    const value = optional(args, 1, ctx, () => new NilPrimitive(null));
    return new Attribute(symbol(args[0], "a field name"), value, undefined, true);
  },
  method: (args, form, ctx) =>
    new Method(symbol(args[0], "a method name"), [equation(args, form, ctx)]),
  send: (args, form, ctx) => {
    checkArity(args, form, 2, Infinity);
    const selector = symbol(args[1], "a selector");
    const rest = args.slice(2).map((a) => ctx.expression(a));
    return new Send(ctx.expression(args[0]), selector, rest);
  },
  new: (args, form, ctx) => {
    checkArity(args, form, 1, Infinity);
    const rest = args.slice(1).map((a) => ctx.expression(a));
    return new New(symbol(args[0], "a class name"), rest);
  },
  arg: (args, form, ctx) => {
    checkArity(args, form, 2);
    return new NamedArgument(symbol(args[0], "an argument name"), ctx.expression(args[1]));
  },
};
