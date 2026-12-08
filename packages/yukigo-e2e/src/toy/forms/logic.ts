/** Forms for logic programs: clauses and goals. */
import {
  AssignOperation,
  Equation,
  Exist,
  Fact,
  Findall,
  ListPattern,
  LogicConstraint,
  UnifyOperation,
  type LiteralPrimitive,
  LiteralPattern,
  type Pattern,
  Rule,
  UnguardedBody,
  VariablePattern,
} from "yukigo-ast";
import type { SExpr } from "../reader.js";
import { checkArity, fail, type Form, type FormContext, symbol } from "../syntax.js";

function patterns(exprs: SExpr[], ctx: FormContext): Pattern[] {
  return exprs.map((expr) => pattern(expr, ctx));
}

/** The items of `(list p...)`, or undefined for anything else. */
const listItems = (expr: SExpr): SExpr[] | undefined => {
  if (expr.kind !== "list" || expr.items.length === 0) {
    return undefined;
  }
  const [head, ...items] = expr.items;
  return head.kind === "symbol" && head.name === "list" ? items : undefined;
};

/**
 * A symbol is a variable, `(list p...)` a list pattern, and a number, string
 * or boolean a literal.
 */
const pattern = (expr: SExpr, ctx: FormContext): Pattern => {
  const items = listItems(expr);
  if (items !== undefined) {
    return new ListPattern(patterns(items, ctx));
  }
  if (expr.kind === "list") {
    return fail("Expected a variable, a literal or (list ...)", expr);
  }
  if (expr.kind === "symbol") {
    return new VariablePattern(symbol(expr, "a variable"));
  }
  return new LiteralPattern(ctx.expression(expr) as LiteralPrimitive);
};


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
  unify: (args, form, ctx) => {
    checkArity(args, form, 2);
    const [left, right] = args.map((a) => ctx.expression(a));
    return new LogicConstraint(new UnifyOperation("Unify", left, right));
  },
  is: (args, form, ctx) => {
    checkArity(args, form, 2);
    const [left, right] = args.map((a) => ctx.expression(a));
    return new LogicConstraint(new AssignOperation("Assign", left, right));
  },
  findall: (args, form, ctx) => {
    checkArity(args, form, 3);
    return new Findall(pattern(args[0], ctx), ctx.expression(args[1]), pattern(args[2], ctx));
  },
  exist: (args, form, ctx) => {
    checkArity(args, form, 1, Infinity);
    return new Exist(symbol(args[0], "a predicate name"), patterns(args.slice(1), ctx));
  },
};
