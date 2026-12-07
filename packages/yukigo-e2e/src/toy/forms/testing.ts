/** Forms for tests and assertions. */
import {
  Assert,
  type Assertion,
  BooleanPrimitive,
  Equality,
  Failure,
  StringPrimitive,
  Test,
  Truth,
} from "yukigo-ast";
import { checkArity, fail, type Form, optional } from "../syntax.js";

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
  "assert-equals": (args, form, ctx) => {
    checkArity(args, form, 2);
    return assertion(new Equality(ctx.expression(args[0]), ctx.expression(args[1])));
  },
  "assert-true": (args, form, ctx) => {
    checkArity(args, form, 1);
    return assertion(new Truth(ctx.expression(args[0])));
  },
  "assert-throws": (args, form, ctx) => {
    checkArity(args, form, 1, 2);
    // Without a message, any error passes: every message contains "".
    const message = optional(args, 1, ctx, () => new StringPrimitive(""));
    return assertion(new Failure(ctx.expression(args[0]), message));
  },
};
