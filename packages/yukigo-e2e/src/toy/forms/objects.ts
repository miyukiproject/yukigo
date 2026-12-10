/** Forms for objects, classes and messages. */
import {
  Attribute,
  Class,
  Method,
  FieldAccess,
  NamedArgument,
  type Visibility,
  New,
  NilPrimitive,
  Object as ObjectNode,
  ObjectConstructor,
  Equation,
  Send,
  Super,
  type SymbolPrimitive,
  UnguardedBody,
} from "yukigo-ast";
import type { SExpr } from "../reader.js";
import { checkArity, fail, type Form, nativeEquation, optional, parameters, symbol } from "../syntax.js";
import { equation } from "./core.js";

/** A member's leading `:private` or `:protected`, and the arguments after it. */
const visibilityOf = (args: SExpr[]): [Visibility | undefined, SExpr[]] => {
  const first = args[0];
  if (first?.kind === "symbol" && (first.name === ":private" || first.name === ":protected")) {
    return [first.name.slice(1) as Visibility, args.slice(1)];
  }
  return [undefined, args];
};

/** `(constructor (params...) body...)`. */
const constructorForm: Form = (args, form, ctx) => {
  checkArity(args, form, 1, Infinity);
  const body = new UnguardedBody(ctx.sequence(args.slice(1)));
  return new ObjectConstructor([new Equation(parameters(args[0], ctx), body)]);
};

/** What a class or an object declares before its members. */
interface Header {
  extendsSymbol?: SymbolPrimitive;
  includes: SymbolPrimitive[];
  members: SExpr[];
}

const includedNames = (expr: SExpr): SymbolPrimitive[] =>
  expr.kind === "list"
    ? expr.items.map((item) => symbol(item, "a mixin name"))
    : fail("Expected a list of mixins after ':includes'", expr);

const HEADER_OPTIONS: Record<string, (header: Header, value: SExpr) => void> = {
  ":extends": (header, value) => {
    header.extendsSymbol = symbol(value, "a superclass name");
  },
  ":includes": (header, value) => {
    header.includes = includedNames(value);
  },
};

const optionAt = (rest: SExpr[], index: number): string | undefined => {
  const expr = rest.at(index);
  return expr?.kind === "symbol" && expr.name in HEADER_OPTIONS ? expr.name : undefined;
};

/** Splits `[:extends Super] [:includes (Mixin...)] members...`. */
const header = (rest: SExpr[]): Header => {
  const result: Header = { includes: [], members: rest };
  let index = 0;
  for (let option = optionAt(rest, index); option !== undefined; option = optionAt(rest, index)) {
    const value = rest.at(index + 1) ?? fail(`Expected a value after '${option}'`, rest[index]);
    HEADER_OPTIONS[option](result, value);
    index += 2;
  }
  result.members = rest.slice(index);
  return result;
};

export const OBJECT_FORMS: Record<string, Form> = {
  object: (args, form, ctx) => {
    checkArity(args, form, 1, Infinity);
    const identifier = symbol(args[0], "an object name");
    const { extendsSymbol, includes, members } = header(args.slice(1));
    const object = new ObjectNode(identifier, ctx.sequence(members));
    object.extendsSymbol = extendsSymbol;
    object.includes = includes;
    return object;
  },
  class: (args, form, ctx) => {
    checkArity(args, form, 1, Infinity);
    const identifier = symbol(args[0], "a class name");
    const { extendsSymbol, includes, members } = header(args.slice(1));
    return new Class({ identifier, extendsSymbol, includes, expression: ctx.sequence(members) });
  },
  field: (all, form, ctx) => {
    const [visibility, args] = visibilityOf(all);
    checkArity(args, form, 1, 2);
    const value = optional(args, 1, ctx, () => new NilPrimitive(null));
    return new Attribute(symbol(args[0], "a field name"), value, undefined, false, visibility);
  },
  "const-field": (args, form, ctx) => {
    checkArity(args, form, 1, 2);
    const value = optional(args, 1, ctx, () => new NilPrimitive(null));
    return new Attribute(symbol(args[0], "a field name"), value, undefined, true);
  },
  method: (all, form, ctx) => {
    const [visibility, args] = visibilityOf(all);
    return new Method(symbol(args[0], "a method name"), [equation(args, form, ctx)], undefined, false, false, visibility);
  },
  "proc-method": (args, form, ctx) =>
    new Method(symbol(args[0], "a method name"), [equation(args, form, ctx, false)]),
  "static-method": (args, form, ctx) =>
    new Method(symbol(args[0], "a method name"), [equation(args, form, ctx)], undefined, false, true),
  "native-method": (args, form) =>
    new Method(symbol(args[0], "a method name"), [nativeEquation(args, form)]),
  constructor: constructorForm,
  super: (args, _form, ctx) => new Super(args.map((a) => ctx.expression(a))),
  get: (args, form, ctx) => {
    checkArity(args, form, 2);
    return new FieldAccess(ctx.expression(args[0]), symbol(args[1], "a field name"));
  },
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
