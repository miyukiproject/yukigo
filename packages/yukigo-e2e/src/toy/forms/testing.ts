/** Forms for tests and assertions. */
import {
  Assert,
  type Assertion,
  BooleanPrimitive,
  Equality,
  Failure,
  type Sequence,
  SimpleType,
  StringPrimitive,
  Test,
  TestGroup,
  Truth,
  TypePattern,
} from "yukigo-ast";
import type { SExpr } from "../reader.js";
import { checkArity, fail, type Form, type FormContext, optional, symbolName } from "../syntax.js";

/** The statements of `(setup e...)`, or undefined if `expr` is something else. */
const isSetup = (expr: SExpr | undefined): expr is Extract<SExpr, { kind: "list" }> =>
  expr?.kind === "list" && expr.items.length > 0 && isSymbolNamed(expr.items[0], "setup");

const isSymbolNamed = (expr: SExpr, name: string): boolean =>
  expr.kind === "symbol" && expr.name === name;

const setupOf = (expr: SExpr | undefined, ctx: FormContext): Sequence | undefined =>
  isSetup(expr) ? ctx.sequence(expr.items.slice(1)) : undefined;

const assertion = (body: Assertion): Assert =>
  new Assert(new BooleanPrimitive(false), body);

export const TESTING_FORMS: Record<string, Form> = {
  test: (args, form, ctx) => {
    checkArity(args, form, 1, Infinity);
    if (args[0].kind !== "string") {
      fail("Expected a test name", args[0]);
    }
    return new Test(ctx.expression(args[0]), ctx.sequence(args.slice(1)));
  },
  group: (args, form, ctx) => {
    checkArity(args, form, 1, Infinity);
    if (args[0].kind !== "string") {
      fail("Expected a group name", args[0]);
    }
    const setup = setupOf(args[1], ctx);
    const body = args.slice(setup === undefined ? 1 : 2);
    return new TestGroup(ctx.expression(args[0]), ctx.sequence(body), undefined, setup);
  },
  "assert-equals": (args, form, ctx) => {
    checkArity(args, form, 2);
    return assertion(new Equality(ctx.expression(args[0]), ctx.expression(args[1])));
  },
  "assert-true": (args, form, ctx) => {
    checkArity(args, form, 1);
    return assertion(new Truth(ctx.expression(args[0])));
  },
  "assert-throws": (all, form, ctx) => {
    // `:type T` at the end checks the raised value's type.
    const typeAt = all.findIndex((a) => a.kind === "symbol" && a.name === ":type");
    const args = typeAt === -1 ? all : all.slice(0, typeAt);
    const pattern =
      typeAt === -1 ? undefined : new TypePattern(new SimpleType(symbolName(all[typeAt + 1], "a type name"), []));
    checkArity(args, form, 1, 2);
    // Without a message, any error passes: every message contains "".
    const message = optional(args, 1, ctx, () => new StringPrimitive(""));
    return assertion(new Failure(ctx.expression(args[0]), message, undefined, pattern));
  },
};
