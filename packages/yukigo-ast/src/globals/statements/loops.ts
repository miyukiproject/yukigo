import type { Visitor } from "../../visitor/index.js";
import type { Expression } from "../expressions/expression.js";
import type { SerializeNode, SourceLocation } from "../generics.js";
import { ASTNode } from "../generics.js";
import { NilPrimitive } from "../primitives.js";
import type { Statement } from "./statement.js";

/**
 * Represents a for-loop control structure for iterating over a sequence or range.
 * @category Statements
 */
export class For extends ASTNode {
  /** @hidden */
  public statements: Statement[];
  /** @hidden */
  public body: Expression;

  constructor(body: Expression, statements: Statement[], loc?: SourceLocation) {
    super(loc);
    this.body = body;
    this.statements = statements;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitFor);
  }
  public toJSON(): SerializeNode {
    return {
      type: "For",
      body: this.body.toJSON(),
      statements: this.statements.map((stmt) => stmt.toJSON()),
    };
  }
}
/**
 * Represents a control flow statement to exit the current loop immediately.
 * @category Statements
 */
export class Break extends ASTNode {
  /** @hidden */
  public body?: Expression;

  constructor(body: Expression = new NilPrimitive(null), loc?: SourceLocation) {
    super(loc);
    this.body = body;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitBreak);
  }
  public toJSON(): SerializeNode {
    return {
      type: "Break",
      body: this.body?.toJSON(),
    };
  }
}
/**
 * Represents a control flow statement to skip the rest of the current loop iteration.
 * @category Statements
 */
export class Continue extends ASTNode {
  /** @hidden */
  public body?: Expression;

  constructor(body: Expression = new NilPrimitive(null), loc?: SourceLocation) {
    super(loc);
    this.body = body;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitContinue);
  }
  public toJSON(): SerializeNode {
    return {
      type: "Continue",
      body: this.body?.toJSON(),
    };
  }
}
