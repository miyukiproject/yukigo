import type { Visitor } from "../../visitor/index.js";
import type { Expression } from "../expressions/expression.js";
import type { SerializeNode, SourceLocation } from "../generics.js";
import { ASTNode } from "../generics.js";
import { NilPrimitive } from "../primitives.js";
import type { SymbolPrimitive } from "../primitives.js";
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
  /** The name `break` and `continue` use to target this statement, when the language has labels. */
  public label?: SymbolPrimitive;

  constructor(body: Expression, statements: Statement[], loc?: SourceLocation, label?: SymbolPrimitive) {
    super(loc);
    this.body = body;
    this.statements = statements;
    this.label = label;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitFor);
  }
  public toJSON(): SerializeNode {
    return {
      type: "For",
      body: this.body.toJSON(),
      statements: this.statements.map((stmt) => stmt.toJSON()),
      ...(this.label && { label: this.label.toJSON() }),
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
  /** The label of the loop or switch to leave; unset targets the innermost one. */
  public label?: SymbolPrimitive;

  constructor(body: Expression = new NilPrimitive(null), loc?: SourceLocation, label?: SymbolPrimitive) {
    super(loc);
    this.body = body;
    this.label = label;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitBreak);
  }
  public toJSON(): SerializeNode {
    return {
      type: "Break",
      body: this.body?.toJSON(),
      ...(this.label && { label: this.label.toJSON() }),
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
  /** The label of the loop to continue; unset targets the innermost one. */
  public label?: SymbolPrimitive;

  constructor(body: Expression = new NilPrimitive(null), loc?: SourceLocation, label?: SymbolPrimitive) {
    super(loc);
    this.body = body;
    this.label = label;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitContinue);
  }
  public toJSON(): SerializeNode {
    return {
      type: "Continue",
      body: this.body?.toJSON(),
      ...(this.label && { label: this.label.toJSON() }),
    };
  }
}
