import type { Expression } from "../globals/expressions.js";
import type {
  SerializeNode,
  SourceLocation} from "../globals/generics.js";
import {
  ASTNode
} from "../globals/generics.js";
import type { Pattern } from "../globals/patterns.js";
import type { Visitor } from "../visitor/index.js";

/**
 * Represents function composition (e.g., f . g).
 * @category Expressions
 */
export class CompositionExpression extends ASTNode {
  /** @hidden */
  public right: Expression;
  /** @hidden */
  public left: Expression;

  constructor(
    left: Expression,
    right: Expression,
    loc?: SourceLocation
  ) {
    super(loc);
    this.left = left;
    this.right = right;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitCompositionExpression);
  }
  public toJSON(): SerializeNode {
    return {
      type: "CompositionExpression",
      left: this.left.toJSON(),
      right: this.right.toJSON(),
    };
  }
}

/**
 * Represents an anonymous function or lambda abstraction.
 *
 * @example
 * \x -> x + 1
 * @category Expressions
 */
export class Lambda extends ASTNode {
  /** @hidden */
  public body: Expression;
  /** @hidden */
  public parameters: Pattern[];

  constructor(
    parameters: Pattern[],
    body: Expression,
    loc?: SourceLocation
  ) {
    super(loc);
    this.parameters = parameters;
    this.body = body;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitLambda);
  }
  public toJSON(): SerializeNode {
    return {
      type: "Lambda",
      body: this.body.toJSON(),
      parameters: this.parameters.map((p) => p.toJSON()),
    };
  }
}
/**
 * Represents a yield statement, often used in generators or coroutines.
 * @category Statements
 */
export class Yield extends ASTNode {
  /** @hidden */
  public expression: Expression;

  constructor(expression: Expression, loc?: SourceLocation) {
    super(loc);
    this.expression = expression;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitYield);
  }
  public toJSON(): SerializeNode {
    return {
      type: "Yield",
      expression: this.expression.toJSON(),
    };
  }
}

/**
 * Represents the application of a function to an argument.
 *
 * @example
 * map (*2) [1..5]
 * @category Expressions
 */
export class Application extends ASTNode {
  /** @hidden */
  public parameter: Expression;
  /** @hidden */
  public functionExpr: Expression;

  constructor(
    functionExpr: Expression,
    parameter: Expression,
    loc?: SourceLocation
  ) {
    super(loc);
    this.functionExpr = functionExpr;
    this.parameter = parameter;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitApplication);
  }
  public toJSON(): SerializeNode {
    return {
      type: "Application",
      function: this.functionExpr.toJSON(),
      parameter: this.parameter.toJSON(),
    };
  }
}
