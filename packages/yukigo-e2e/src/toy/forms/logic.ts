/** Forms for logic programs: clauses and goals. */
import {
  Equation,
  Exist,
  Fact,
  type LiteralPrimitive,
  LiteralPattern,
  type Pattern,
  Rule,
  UnguardedBody,
  VariablePattern,
} from "yukigo-ast";
import type { SExpr } from "../reader.js";
import { checkArity, fail, type Form, type FormContext, symbol } from "../syntax.js";

/** A symbol is a variable; a number, string or boolean is a literal. */
const pattern = (expr: SExpr, ctx: FormContext): Pattern => {
  if (expr.kind === "list") {
    return fail("Expected a variable or a literal", expr);
  }
  if (expr.kind === "symbol") {
    return new VariablePattern(symbol(expr, "a variable"));
  }
  return new LiteralPattern(ctx.expression(expr) as LiteralPrimitive);
};

const patterns = (exprs: SExpr[], ctx: FormContext): Pattern[] =>
  exprs.map((expr) => pattern(expr, ctx));

const paramList = (expr: SExpr, ctx: FormContext): Pattern[] =>
  expr.kind === "list" ? patterns(expr.items, ctx) : fail("Expected (params...)", expr);

export const LOGIC_FORMS: Record<string, Form> = {
  fact: (args, form, ctx) => {
    checkArity(args, form, 1, Infinity);
    return new Fact(symbol(args[0], "a predicate name"), patterns(args.slice(1), ctx));
  },
  rule: (args, form, ctx) => {
    checkArity(args, form, 2, Infinity);
    const body = new UnguardedBody(ctx.sequence(args.slice(2)));
    const equation = new Equation(paramList(args[1], ctx), body);
    return new Rule(symbol(args[0], "a predicate name"), [equation]);
  },
  exist: (args, form, ctx) => {
    checkArity(args, form, 1, Infinity);
    return new Exist(symbol(args[0], "a predicate name"), patterns(args.slice(1), ctx));
  },
};
