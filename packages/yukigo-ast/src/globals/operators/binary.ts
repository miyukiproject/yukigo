import type { Visitor } from "../../visitor/index.js";
import type { Expression } from "../expressions/expression.js";
import type { SerializeNode, SourceLocation } from "../generics.js";
import { ASTNode } from "../generics.js";
import type {
  ArithmeticBinaryOperator,
  BitwiseBinaryOperator,
  ListBinaryOperator,
  LogicalBinaryOperator,
} from "./kinds.js";

/**
 * Represents a binary arithmetic operation like addition or multiplication.
 * @category Operators
 */
export class ArithmeticBinaryOperation extends ASTNode {
  /** @hidden */
  public right: Expression;
  /** @hidden */
  public left: Expression;
  /** @hidden */
  public operator: ArithmeticBinaryOperator;

  constructor(
    operator: ArithmeticBinaryOperator,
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
    return this.dispatchVisit(visitor, visitor.visitArithmeticBinaryOperation);
  }
  public toJSON(): SerializeNode {
    return {
      type: "ArithmeticBinaryOperation",
      operator: this.operator,
      left: this.left,
      right: this.right,
    };
  }
}

/**
 * Represents a binary operation on lists, such as concatenation.
 * @category Operators
 */
export class ListBinaryOperation extends ASTNode {
  /** @hidden */
  public right: Expression;
  /** @hidden */
  public left: Expression;
  /** @hidden */
  public operator: ListBinaryOperator;

  constructor(
    operator: ListBinaryOperator,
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
    return this.dispatchVisit(visitor, visitor.visitListBinaryOperation);
  }
  public toJSON(): SerializeNode {
    return {
      type: "ListBinaryOperation",
      operator: this.operator,
      left: this.left,
      right: this.right,
    };
  }
}

/**
 * Represents a binary logical operation like AND or OR.
 * @category Operators
 */
export class LogicalBinaryOperation extends ASTNode {
  /** @hidden */
  public right: Expression;
  /** @hidden */
  public left: Expression;
  /** @hidden */
  public operator: LogicalBinaryOperator;

  constructor(
    operator: LogicalBinaryOperator,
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
    return this.dispatchVisit(visitor, visitor.visitLogicalBinaryOperation);
  }
  public toJSON(): SerializeNode {
    return {
      type: "LogicalBinaryOperation",
      operator: this.operator,
      left: this.left,
      right: this.right,
    };
  }
}

/**
 * Represents a binary bitwise operation like AND, OR, XOR.
 * @category Operators
 */
export class BitwiseBinaryOperation extends ASTNode {
  /** @hidden */
  public right: Expression;
  /** @hidden */
  public left: Expression;
  /** @hidden */
  public operator: BitwiseBinaryOperator;

  constructor(
    operator: BitwiseBinaryOperator,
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
    return this.dispatchVisit(visitor, visitor.visitBitwiseBinaryOperation);
  }
  public toJSON(): SerializeNode {
    return {
      type: "BitwiseBinaryOperation",
      operator: this.operator,
      left: this.left,
      right: this.right,
    };
  }
}
