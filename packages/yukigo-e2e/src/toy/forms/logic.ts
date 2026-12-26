/** Forms for logic programs: clauses and goals. */
import {
  AssignOperation,
  ComparisonOperation,
  AtomPrimitive,
  FunctorExpression,
  FunctorPattern,
  Cut,
  Disjunction,
  Equation,
  Exist,
  Fact,
  Findall,
  ListPattern,
  LogicConstraint,
  NativeBody,
  UnifyOperation,
  type LiteralPrimitive,
  LiteralPattern,
  type Pattern,
  Rule,
  UnguardedBody,
  VariablePattern,
} from "yukigo-ast";
import type { SExpr } from "../reader.js";
import { checkArity, fail, type Form, type FormContext, symbol, symbolName } from "../syntax.js";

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

/** The form name and arguments of `(name a...)` with at least one argument, or undefined. */
const formParts = (expr: SExpr): { name: string; args: SExpr[] } | undefined => {
  if (expr.kind !== "list" || expr.items.length < 2) {
    return undefined;
  }
  const [head, ...args] = expr.items;
  return head.kind === "symbol" ? { name: head.name, args } : undefined;
};

/** `(atom name)` as a literal pattern, `(term f p...)` as a functor pattern. */
const termPattern = (expr: SExpr, ctx: FormContext): Pattern | undefined => {
  const parts = formParts(expr);
  if (parts === undefined) {
    return undefined;
  }
  const [name, ...args] = parts.args;
  if (parts.name === "atom") {
    return args.length === 0 ? new LiteralPattern(new AtomPrimitive(symbolName(name, "an atom name"))) : undefined;
  }
  return parts.name === "term" ? new FunctorPattern(symbol(name, "a functor name"), patterns(args, ctx)) : undefined;
};

/**
 * A symbol is a variable, `(list p...)` a list pattern, `(atom name)` and
 * `(term f p...)` an atom and a compound term, and a number, string or
 * boolean a literal.
 */
const pattern = (expr: SExpr, ctx: FormContext): Pattern => {
  const items = listItems(expr);
  if (items !== undefined) {
    return new ListPattern(patterns(items, ctx));
  }
  const term = termPattern(expr, ctx);
  if (term !== undefined) {
    return term;
  }
  if (expr.kind === "list") {
    return fail("Expected a variable, a literal, (list ...), (atom ...) or (term ...)", expr);
  }
  if (expr.kind === "symbol") {
    return new VariablePattern(symbol(expr, "a variable"));
  }
  return new LiteralPattern(ctx.expression(expr) as LiteralPrimitive);
};


const paramList = (expr: SExpr, ctx: FormContext): Pattern[] =>
  expr.kind === "list" ? patterns(expr.items, ctx) : fail("Expected (params...)", expr);

/** `(identical a b)` and `(variant a b)`: a comparison of terms, in a logic constraint. */
const termComparison = (
  operator: "Same" | "Similar",
  args: SExpr[],
  form: Parameters<Form>[1],
  ctx: FormContext,
): LogicConstraint => {
  checkArity(args, form, 2);
  const [left, right] = ctx.logic(() => args.map((a) => ctx.expression(a)));
  return new LogicConstraint(new ComparisonOperation(operator, left, right));
};

export const LOGIC_FORMS: Record<string, Form> = {
  fact: (args, form, ctx) => {
    checkArity(args, form, 1, Infinity);
    return new Fact(symbol(args[0], "a predicate name"), patterns(args.slice(1), ctx));
  },
  "native-rule": (args, form, ctx) => {
    checkArity(args, form, 2);
    const params = paramList(args[1], ctx);
    const name = symbol(args[0], "a predicate name");
    return new Rule(name, [new Equation(params, new NativeBody(undefined, `${name.value}/${params.length}`))]);
  },
  rule: (args, form, ctx) => {
    checkArity(args, form, 2, Infinity);
    const body = new UnguardedBody(ctx.logic(() => ctx.sequence(args.slice(2))));
    const equation = new Equation(paramList(args[1], ctx), body);
    return new Rule(symbol(args[0], "a predicate name"), [equation]);
  },
  unify: (args, form, ctx) => {
    checkArity(args, form, 2);
    const [left, right] = ctx.logic(() => args.map((a) => ctx.expression(a)));
    return new LogicConstraint(new UnifyOperation("Unify", left, right));
  },
  disunify: (args, form, ctx) => {
    checkArity(args, form, 2);
    const [left, right] = ctx.logic(() => args.map((a) => ctx.expression(a)));
    return new LogicConstraint(new UnifyOperation("NotUnify", left, right));
  },
  identical: (args, form, ctx) => termComparison("Same", args, form, ctx),
  variant: (args, form, ctx) => termComparison("Similar", args, form, ctx),
  is: (args, form, ctx) => {
    checkArity(args, form, 2);
    const [left, right] = ctx.logic(() => args.map((a) => ctx.expression(a)));
    return new LogicConstraint(new AssignOperation("Assign", left, right));
  },
  findall: (args, form, ctx) => {
    checkArity(args, form, 3);
    return new Findall(pattern(args[0], ctx), ctx.logic(() => ctx.expression(args[1])), pattern(args[2], ctx));
  },
  either: (args, form, ctx) => {
    checkArity(args, form, 2, Infinity);
    return new Disjunction(ctx.logic(() => args.map((a) => ctx.expression(a))));
  },
  cut: (args, form) => {
    checkArity(args, form, 0);
    return new Cut();
  },
  atom: (args, form) => {
    checkArity(args, form, 1);
    return new AtomPrimitive(symbolName(args[0], "an atom name"));
  },
  term: (args, form, ctx) => {
    checkArity(args, form, 1, Infinity);
    return new FunctorExpression(
      symbol(args[0], "a functor name"),
      ctx.logic(() => args.slice(1).map((a) => ctx.expression(a))),
    );
  },
  exist: (args, form, ctx) => {
    checkArity(args, form, 1, Infinity);
    return new Exist(symbol(args[0], "a predicate name"), patterns(args.slice(1), ctx));
  },
};
