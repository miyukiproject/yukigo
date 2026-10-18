import type { Visitor } from "../../visitor/index.js";
import type { Expression } from "../expressions/expression.js";
import type { SerializeNode, SourceLocation } from "../generics.js";
import { ASTNode } from "../generics.js";
import type { ComparisonOperatorType, StringBinaryOperator } from "./kinds.js";

/**
 * Represents a comparison between two values (e.g., >, <, ==).
 * @category Operators
 */
export class ComparisonOperation extends ASTNode {
  /** @hidden */
  public right: Expression;
  /** @hidden */
  public left: Expression;
  /** @hidden */
  public operator: ComparisonOperatorType;

  constructor(
    operator: ComparisonOperatorType,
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
    return this.dispatchVisit(visitor, visitor.visitComparisonOperation);
  }
  public toJSON(): SerializeNode {
    return {
      type: "ComparisonOperation",
      operator: this.operator,
      left: this.left,
      right: this.right,
    };
  }
}

/**
 * Represents an operation specific to string manipulation.
 * @category Operators
 */
export class StringOperation extends ASTNode {
  /** @hidden */
  public right: Expression;
  /** @hidden */
  public left: Expression;
  /** @hidden */
  public operator: StringBinaryOperator;

  constructor(
    operator: StringBinaryOperator,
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
    return this.dispatchVisit(visitor, visitor.visitStringOperation);
  }
  public toJSON(): SerializeNode {
    return {
      type: "StringOperation",
      operator: this.operator,
      left: this.left,
      right: this.right,
    };
  }
}
