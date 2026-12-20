/** Unary operators, and `++` and `--`, which write their operand back. */
import {
  BitwiseUnaryOperation,
  LogicalUnaryOperation,
  Sequence,
  Variable,
} from "yukigo-ast";
import type { Increment, Unary } from "../parser/syntax.js";
import { arithmetic, negate } from "./arithmetic.js";
import { num, sym } from "./builders.js";
import type { LoweringContext } from "./context.js";
import { castPrimitive, typed, type Typed, widen } from "./conversions.js";
import { lowerExpr } from "./expression.js";
import { placeOf } from "./places.js";
import { promoteUnary, T, unbox } from "./types.js";

export const lowerUnary = (node: Unary, ctx: LoweringContext): Typed => {
  const value = lowerExpr(node.expression, ctx);
  switch (node.op) {
    case "-":
      return negate(value);
    case "+":
      return typed(widen(value, promoteUnary(value.type)), promoteUnary(value.type));
    case "!":
      return typed(new LogicalUnaryOperation("Negation", value.node), T.boolean);
    case "~":
      return typed(new BitwiseUnaryOperation("BitwiseNot", widen(value, promoteUnary(value.type))), promoteUnary(value.type));
  }
};

/** The operand plus or minus one, back in its own type: `c++` on a char gives a char. */
const step = (op: "++" | "--", value: Typed): Typed =>
  castPrimitive(arithmetic(op === "++" ? "+" : "-", value, typed(num(1), T.int)), unbox(value.type));

/**
 * `++x` answers the new value, `x++` the old one. As a statement both are
 * `++x`, which `lowerStatementExpression` asks for with `asStatement`.
 */
export const lowerIncrement = (node: Increment, ctx: LoweringContext, asStatement = false): Typed => {
  const place = placeOf(node.expression, ctx);
  const type = place.read.type;
  if (node.kind === "PreIncrement" || asStatement) {
    const write = place.write(step(node.op, place.read).node);
    return typed(place.setup.length === 0 ? write : new Sequence([...place.setup, write]), type);
  }
  const old = ctx.fresh("old");
  const statements = [
    ...place.setup,
    new Variable(sym(old), place.read.node),
    place.write(step(node.op, typed(sym(old), type)).node),
    sym(old),
  ];
  return typed(new Sequence(statements), type);
};
