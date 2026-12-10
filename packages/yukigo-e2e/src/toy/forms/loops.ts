/** Forms for loops, switch, break and continue. */
import {
  Break,
  Case,
  Continue,
  For,
  ForLoop,
  Generator,
  Repeat,
  type Statement,
  Switch,
  type SymbolPrimitive,
  While,
} from "yukigo-ast";
import type { SExpr } from "../reader.js";
import { checkArity, fail, type Form, type FormContext, symbol, symbolName } from "../syntax.js";

/** The leading `:label name` and `:fallthrough` of a form, and what follows them. */
interface Options {
  label?: SymbolPrimitive;
  fallthrough: boolean;
  rest: SExpr[];
}

const options = (args: SExpr[]): Options => {
  const result: Options = { fallthrough: false, rest: args };
  let index = 0;
  for (;;) {
    const expr = args.at(index);
    if (expr?.kind !== "symbol") break;
    if (expr.name === ":label") {
      const name = args.at(index + 1) ?? fail("Expected a name after ':label'", expr);
      result.label = symbol(name, "a label");
      index += 2;
    } else if (expr.name === ":fallthrough") {
      result.fallthrough = true;
      index += 1;
    } else {
      break;
    }
  }
  result.rest = args.slice(index);
  return result;
};

/** `(in x xs)` is a generator; anything else is a guard. */
const forStatement = (expr: SExpr, ctx: FormContext): Statement =>
  expr.kind === "list" && expr.items[0]?.kind === "symbol" && expr.items[0].name === "in"
    ? expr.items.length === 3
      ? new Generator(symbol(expr.items[1], "a loop variable"), ctx.expression(expr.items[2]))
      : fail("Expected (in name expression)", expr)
    : ctx.expression(expr);

const CASE_SHAPE = "Expected (case value body...) or (default body...)";

const switchForm: Form = (args, form, ctx) => {
  const { label, fallthrough, rest } = options(args);
  checkArity(rest, form, 1, Infinity);
  const cases: Case[] = [];
  let defaultExpr;
  for (const clause of rest.slice(1)) {
    if (clause.kind !== "list" || clause.items.length === 0) fail(CASE_SHAPE, clause);
    const items = (clause as Extract<SExpr, { kind: "list" }>).items;
    const name = symbolName(items[0], "case or default");
    if (name === "case" && items.length >= 2) {
      cases.push(new Case(ctx.expression(items[1]), ctx.sequence(items.slice(2))));
    } else if (name === "default") {
      defaultExpr = ctx.sequence(items.slice(1));
    } else {
      fail(CASE_SHAPE, clause);
    }
  }
  return new Switch(ctx.expression(rest[0]), cases, defaultExpr, undefined, fallthrough, label);
};

export const LOOP_FORMS: Record<string, Form> = {
  while: (args, form, ctx) => {
    const { label, rest } = options(args);
    checkArity(rest, form, 1, Infinity);
    return new While(ctx.expression(rest[0]), ctx.sequence(rest.slice(1)), undefined, label);
  },
  repeat: (args, form, ctx) => {
    const { label, rest } = options(args);
    checkArity(rest, form, 1, Infinity);
    return new Repeat(ctx.expression(rest[0]), ctx.sequence(rest.slice(1)), undefined, label);
  },
  "for-loop": (args, form, ctx) => {
    const { label, rest } = options(args);
    checkArity(rest, form, 3, Infinity);
    return new ForLoop({
      initialization: ctx.expression(rest[0]),
      condition: ctx.expression(rest[1]),
      update: ctx.expression(rest[2]),
      body: ctx.sequence(rest.slice(3)),
      label,
    });
  },
  for: (args, form, ctx) => {
    const { label, rest } = options(args);
    checkArity(rest, form, 1, Infinity);
    const head = rest[0];
    const statements =
      head.kind === "list"
        ? head.items.map((item) => forStatement(item, ctx))
        : fail("Expected a list of (in name expression) and guards", head);
    return new For(ctx.sequence(rest.slice(1)), statements, undefined, label);
  },
  switch: switchForm,
  break: (args, form, ctx) => {
    const { label, rest } = options(args);
    checkArity(rest, form, 0, 1);
    return new Break(rest.length > 0 ? ctx.expression(rest[0]) : undefined, undefined, label);
  },
  continue: (args, form) => {
    const { label, rest } = options(args);
    checkArity(rest, form, 0);
    return new Continue(undefined, undefined, label);
  },
};
