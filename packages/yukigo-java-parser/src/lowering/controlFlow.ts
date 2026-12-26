/**
 * Loops, `try` and `switch`. Loops lower to the core's loop nodes, which it
 * cannot run yet (roadmap A2). A `switch` whose cases do not fall through is
 * an `if` chain, which the core runs; any other `switch` stays a `Switch`.
 */
import {
  Assignment,
  Catch,
  For,
  ForLoop,
  Generator,
  LogicalBinaryOperation,
  SimpleType,
  type Statement,
  Try,
  TypePattern,
  Variable,
  VariablePattern,
  While,
} from "yukigo-ast";
import type { CatchClause, DoWhileStmt, ForEachStmt, ForStmt, TryStmt, TypeRef, WhileStmt } from "../parser/syntax.js";
import { block, bool, loc, send, seq, sym } from "./builders.js";
import type { LoweringContext } from "./context.js";
import { lowerExpr } from "./expression.js";
import { lowerBlock, lowerBody, lowerStatementExpression, lowerStatements } from "./statements.js";
import { elementType } from "./types.js";

export { lowerSwitch } from "./switch.js";

export const lowerWhile = (node: WhileStmt, ctx: LoweringContext): Statement =>
  new While(lowerExpr(node.condition, ctx).node, lowerBody(node.body, ctx), loc(node.line));

/**
 * `do body while (c)` is `first = true; while (first || c) { first = false; body }`:
 * a `continue` in the body still evaluates the condition, as in Java.
 */
export const lowerDoWhile = (node: DoWhileStmt, ctx: LoweringContext): Statement[] => {
  const first = ctx.fresh("first");
  const condition = new LogicalBinaryOperation("Or", sym(first), lowerExpr(node.condition, ctx).node);
  const body = seq([new Assignment(sym(first), bool(false)), lowerBody(node.body, ctx)]);
  return [new Variable(sym(first), bool(true)), new While(condition, body, loc(node.line))];
};

export const lowerFor = (node: ForStmt, ctx: LoweringContext): Statement =>
  ctx.scoped(
    () =>
      new ForLoop(
        {
          initialization: seq(lowerStatements(node.init, ctx)),
          condition: node.condition === undefined ? bool(true) : lowerExpr(node.condition, ctx).node,
          update: seq(node.update.map((u) => lowerStatementExpression(u, ctx))),
          body: lowerBody(node.body, ctx),
        },
        loc(node.line),
      ),
  );

/** The type of an enhanced `for`'s variable: as declared, or for `var`, what the array or `Iterable<T>` holds. */
const loopVariableType = (node: ForEachStmt, iterable: TypeRef): TypeRef => {
  if (node.type.name !== "var") {
    return node.type;
  }
  return iterable.dims > 0 ? elementType(iterable) : (iterable.args.at(0) ?? { name: "Object", args: [], dims: 0 });
};

/**
 * An enhanced `for`. Over an array it is the core's `For`. Over anything else
 * it is what Java says it means: `for (Iterator it = xs.iterator(); it.hasNext();) { T x = it.next(); ... }`,
 * so a program's own `Iterable` works as the library's collections do.
 */
export const lowerForEach = (node: ForEachStmt, ctx: LoweringContext): Statement =>
  ctx.scoped(() => {
    const iterable = lowerExpr(node.iterable, ctx);
    ctx.declare(node.name, loopVariableType(node, iterable.type));
    if (iterable.type.dims > 0) {
      const generator = new Generator(sym(node.name, node.line), iterable.node, loc(node.line));
      return new For(lowerBody(node.body, ctx), [generator], loc(node.line));
    }
    const iterator = ctx.fresh("iterator");
    const next = new Variable(sym(node.name, node.line), send(sym(iterator), "next", [], node.line), undefined, loc(node.line));
    return new ForLoop(
      {
        initialization: seq([new Variable(sym(iterator), send(iterable.node, "iterator", [], node.line))]),
        condition: send(sym(iterator), "hasNext", [], node.line),
        update: seq([]),
        body: block([next, lowerBody(node.body, ctx)], node.line),
      },
      loc(node.line),
    );
  });

/** One `catch` per type: `catch (A | B e)` is a catch for `A` and one for `B` with the same body. */
const lowerCatch = (clause: CatchClause, ctx: LoweringContext): Catch[] =>
  clause.types.map((type) =>
    ctx.scoped(() => {
      ctx.declare(clause.name, type);
      const pattern = new TypePattern(new SimpleType(type.name, []), new VariablePattern(sym(clause.name)), loc(clause.line));
      return new Catch([pattern], lowerBlock(clause.body, ctx), loc(clause.line));
    }),
  );

export const lowerTry = (node: TryStmt, ctx: LoweringContext): Statement =>
  new Try(
    lowerBlock(node.body, ctx),
    node.catches.flatMap((c) => lowerCatch(c, ctx)),
    node.finally === undefined ? seq([]) : lowerBlock(node.finally, ctx),
    loc(node.line),
  );

