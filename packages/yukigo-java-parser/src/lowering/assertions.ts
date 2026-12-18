/**
 * JUnit's assertions, as yukigo assertions. They work anywhere in a test
 * class, as yukigo evaluates `Assert` in any body.
 */
import {
  ArithmeticBinaryOperation,
  ArithmeticUnaryOperation,
  Assert,
  ComparisonOperation,
  Equality,
  type Expression,
  Failure,
  New,
  Raise,
  Truth,
  SimpleType,
  TypePattern,
} from "yukigo-ast";
import type { Call, ClassLiteral, Expr, Lambda } from "../parser/syntax.js";
import { bool, loc, nil, str, sym } from "./builders.js";
import { JavaUnsupported, type LoweringContext } from "./context.js";
import { asNumber, typed, type Typed } from "./conversions.js";
import { lowerExpr } from "./expression.js";
import { lowerBlock } from "./statements.js";
import { isChar, isNumeric, T } from "./types.js";

type AssertionLowering = (args: Typed[], node: Call, ctx: LoweringContext) => Expression;

const assertion = (negated: boolean, body: Truth | Equality | Failure, line?: number): Assert =>
  new Assert(bool(negated), body, loc(line));

const isNull = (value: Typed): Expression => new ComparisonOperation("Same", value.node, nil());

/** Expected and actual as Java compares them: a char next to a number is its code. */
const comparable = (expected: Typed, actual: Typed): [Expression, Expression] =>
  isNumeric(expected.type) && isNumeric(actual.type) && isChar(expected.type) !== isChar(actual.type)
    ? [asNumber(expected), asNumber(actual)]
    : [expected.node, actual.node];

const equals = (negated: boolean): AssertionLowering => (args, node) => {
  const [expected, actual] = args;
  const delta = args.at(2);
  if (delta !== undefined && isNumeric(delta.type)) {
    const difference = new ArithmeticUnaryOperation("Absolute", new ArithmeticBinaryOperation("Minus", asNumber(expected), asNumber(actual)));
    return assertion(negated, new Truth(new ComparisonOperation("LessOrEqualThan", difference, delta.node)), node.line);
  }
  return assertion(negated, new Equality(...comparable(expected, actual)), node.line);
};

const truth = (negated: boolean, test: (args: Typed[]) => Expression): AssertionLowering => (args, node) =>
  assertion(negated, new Truth(test(args)), node.line);

/** The code an `assertThrows` runs: the body of its lambda. */
const thrower = (node: Call, ctx: LoweringContext): Expression => {
  const lambda = node.args.find((a): a is Lambda => a.kind === "Lambda");
  if (lambda === undefined) {
    throw new JavaUnsupported(`${node.name} without a lambda`, node.line);
  }
  return lambda.body.kind === "Block" ? lowerBlock(lambda.body, ctx) : lowerExpr(lambda.body, ctx).node;
};

/** `assertThrows(T.class, ...)` checks the exception's type, as a `catch (T e)` would. */
const thrownType = (node: Call): TypePattern | undefined => {
  const literal = node.args.find((a): a is ClassLiteral => a.kind === "ClassLiteral");
  return literal === undefined ? undefined : new TypePattern(new SimpleType(literal.type.name, []), undefined, loc(node.line));
};

const lowerings: Readonly<Record<string, AssertionLowering>> = {
  assertEquals: equals(false),
  assertNotEquals: equals(true),
  assertTrue: truth(false, ([value]) => value.node),
  assertFalse: truth(true, ([value]) => value.node),
  assertNull: truth(false, ([value]) => isNull(value)),
  assertNotNull: truth(true, ([value]) => isNull(value)),
  assertSame: truth(false, ([a, b]) => new ComparisonOperation("Same", a.node, b.node)),
  assertNotSame: truth(true, ([a, b]) => new ComparisonOperation("Same", a.node, b.node)),
  fail: (args, node) => new Raise(new New(sym("AssertionError"), [args.at(0)?.node ?? str("")], loc(node.line))),
};

const lambdaLowerings: Readonly<Record<string, (node: Call, ctx: LoweringContext) => Expression>> = {
  assertThrows: (node, ctx) => assertion(false, new Failure(thrower(node, ctx), nil(), loc(node.line), thrownType(node)), node.line),
  assertDoesNotThrow: (node, ctx) => assertion(true, new Failure(thrower(node, ctx), nil()), node.line),
};

const isAssertionsClass = (target: Expr | undefined, ctx: LoweringContext): boolean =>
  target?.kind === "Name" && ["Assertions", "Assert"].includes(target.name) && ctx.local(target.name) === undefined;

/** A JUnit assertion: an unqualified call the class does not declare, or one on `Assertions`. */
export const isAssertion = (node: Call, ctx: LoweringContext): boolean => {
  const known = Object.hasOwn(lowerings, node.name) || Object.hasOwn(lambdaLowerings, node.name);
  const unqualified = node.target === undefined && ctx.methods(node.name, node.args.length).length === 0;
  return known && (unqualified || isAssertionsClass(node.target as Expr | undefined, ctx));
};

export const lowerAssertion = (node: Call, ctx: LoweringContext): Typed => {
  if (Object.hasOwn(lambdaLowerings, node.name)) {
    return typed(lambdaLowerings[node.name](node, ctx), T.void);
  }
  const args = node.args.map((a) => lowerExpr(a, ctx));
  return typed(lowerings[node.name](args, node, ctx), T.void);
};
