import type { Visitor } from "../../visitor/index.js";
import type { Expression } from "../expressions/expression.js";
import type { SerializeNode, SourceLocation } from "../generics.js";
import { ASTNode } from "../generics.js";
import type {
  ArithmeticUnaryOperator,
  BitwiseUnaryOperator,
  ListUnaryOperator,
  LogicalUnaryOperator,
} from "./kinds.js";

/**
 * Represents a unary arithmetic operation like negation (-x).
 * @category Operators
 */
export class ArithmeticUnaryOperation extends ASTNode {
  /** @hidden */
  public operand: Expression;
  /** @hidden */
  public operator: ArithmeticUnaryOperator;

  constructor(
    operator: ArithmeticUnaryOperator,
    operand: Expression,
    loc?: SourceLocation
  ) {
    super(loc);
    this.operator = operator;
    this.operand = operand;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitArithmeticUnaryOperation);
  }
  public toJSON(): SerializeNode {
    return {
      type: "ArithmeticUnaryOperation",
      operator: this.operator,
      operand: this.operand,
    };
  }
}

/**
 * Represents a unary operation on a list, such as getting the head or tail.
 * @category Operators
 */
export class ListUnaryOperation extends ASTNode {
  /** @hidden */
  public operand: Expression;
  /** @hidden */
  public operator: ListUnaryOperator;

  constructor(
    operator: ListUnaryOperator,
    operand: Expression,
    loc?: SourceLocation
  ) {
    super(loc);
    this.operator = operator;
    this.operand = operand;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitListUnaryOperation);
  }
  public toJSON(): SerializeNode {
    return {
      type: "ListUnaryOperation",
      operator: this.operator,
      operand: this.operand,
    };
  }
}

/**
 * Represents a unary logical operation like NOT.
 * @category Operators
 */
export class LogicalUnaryOperation extends ASTNode {
  /** @hidden */
  public operand: Expression;
  /** @hidden */
  public operator: LogicalUnaryOperator;

  constructor(
    operator: LogicalUnaryOperator,
    operand: Expression,
    loc?: SourceLocation
  ) {
    super(loc);
    this.operator = operator;
    this.operand = operand;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitLogicalUnaryOperation);
  }
  public toJSON(): SerializeNode {
    return {
      type: "LogicalUnaryOperation",
      operator: this.operator,
      operand: this.operand,
    };
  }
}

/**
 * Represents a unary bitwise operation like NOT (complement).
 * @category Operators
 */
export class BitwiseUnaryOperation extends ASTNode {
  /** @hidden */
  public operand: Expression;
  /** @hidden */
  public operator: BitwiseUnaryOperator;

  constructor(
    operator: BitwiseUnaryOperator,
    operand: Expression,
    loc?: SourceLocation
  ) {
    super(loc);
    this.operator = operator;
    this.operand = operand;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitBitwiseUnaryOperation);
  }
  public toJSON(): SerializeNode {
    return {
      type: "BitwiseUnaryOperation",
      operator: this.operator,
      operand: this.operand,
    };
  }
}
