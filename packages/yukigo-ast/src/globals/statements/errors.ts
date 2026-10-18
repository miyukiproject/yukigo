import type { Visitor } from "../../visitor/index.js";
import type { Expression } from "../expressions/expression.js";
import type { SerializeNode, SourceLocation } from "../generics.js";
import { ASTNode } from "../generics.js";
import type { Pattern } from "../patterns.js";

/**
 * Represents a catch block for handling exceptions thrown in a try block.
 * @category Statements
 */
export class Catch extends ASTNode {
  /** @hidden */
  public body: Expression;
  /** @hidden */
  public patterns: Pattern[];

  constructor(patterns: Pattern[], body: Expression, loc?: SourceLocation) {
    super(loc);
    this.patterns = patterns;
    this.body = body;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitCatch);
  }
  public toJSON(): SerializeNode {
    return {
      type: "Catch",
      patterns: this.patterns.map((pat) => pat.toJSON()),
      body: this.body.toJSON(),
    };
  }
}
/**
 * Represents a try block, wrapping code that might throw exceptions.
 *
 * @example
 * try { ... } catch e : DomainException { ... }
 * @category Statements
 */
export class Try extends ASTNode {
  /** @hidden */
  public finallyExpr: Expression;
  /** @hidden */
  public catchExpr: Catch[];
  /** @hidden */
  public body: Expression;

  constructor(
    body: Expression,
    catchExpr: Catch[],
    finallyExpr: Expression,
    loc?: SourceLocation,
  ) {
    super(loc);
    this.body = body;
    this.catchExpr = catchExpr;
    this.finallyExpr = finallyExpr;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitTry);
  }
  public toJSON(): SerializeNode {
    return {
      type: "Try",
      body: this.body.toJSON(),
      catch: this.catchExpr.map(({ patterns, body }) => ({
        condition: patterns.map((pattern) => pattern.toJSON()),
        body: body.toJSON(),
      })),
      finally: this.finallyExpr.toJSON(),
    };
  }
}

/**
 * Represents an explicit raising or throwing of an exception or error.
 * @category Statements
 */
export class Raise extends ASTNode {
  /** @hidden */
  public body: Expression;

  constructor(body: Expression, loc?: SourceLocation) {
    super(loc);
    this.body = body;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitRaise);
  }
  public toJSON(): SerializeNode {
    return {
      type: "Raise",
      body: this.body.toJSON(),
    };
  }
}
