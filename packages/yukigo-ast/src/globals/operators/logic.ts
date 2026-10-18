import type { Visitor } from "../../visitor/index.js";
import type { Expression } from "../expressions/expression.js";
import type { SerializeNode, SourceLocation } from "../generics.js";
import { ASTNode } from "../generics.js";
import type { AssignOperator, UnifyOperator } from "./kinds.js";

/**
 * Represents a unification operation (=), fundamental to logic programming.
 *
 * @example
 * X = 5
 * @category Logic
 */
export class UnifyOperation extends ASTNode {
  /** @hidden */
  public right: Expression;
  /** @hidden */
  public left: Expression;
  /** @hidden */
  public operator: UnifyOperator;

  constructor(
    operator: UnifyOperator,
    left: Expression,
    right: Expression,
    loc?: SourceLocation
  ) {
    super(loc);
    this.operator = operator;
    this.left = left;
    this.right = right;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitUnifyOperation);
  }
  public toJSON(): SerializeNode {
    return {
      type: "UnifyOperation",
      operator: this.operator,
      left: this.left,
      right: this.right,
    };
  }
}

/**
 * Represents an in-place assignment operation (e.g., +=, -=).
 * @category Operators
 */
export class AssignOperation extends ASTNode {
  /** @hidden */
  public right: Expression;
  /** @hidden */
  public left: Expression;
  /** @hidden */
  public operator: AssignOperator;

  constructor(
    operator: AssignOperator,
    left: Expression,
    right: Expression,
    loc?: SourceLocation
  ) {
    super(loc);
    this.operator = operator;
    this.left = left;
    this.right = right;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitAssignOperation);
  }
  public toJSON(): SerializeNode {
    return {
      type: "AssignOperation",
      operator: this.operator,
      left: this.left,
      right: this.right,
    };
  }
}
