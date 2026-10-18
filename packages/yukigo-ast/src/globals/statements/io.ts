import type { Visitor } from "../../visitor/index.js";
import type { Expression } from "../expressions/expression.js";
import type { SerializeNode, SourceLocation } from "../generics.js";
import { ASTNode } from "../generics.js";
import type { SymbolPrimitive } from "../primitives.js";

/**
 * Represents a command to output data to the standard output.
 * @category Statements
 */
export class Print extends ASTNode {
  /** @hidden */
  public expression: Expression;

  constructor(expression: Expression, loc?: SourceLocation) {
    super(loc);
    this.expression = expression;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitPrint);
  }
  public toJSON(): SerializeNode {
    return {
      type: "Print",
      expression: this.expression.toJSON(),
    };
  }
}
/**
 * Represents a command to read input from the user or standard input.
 * @category Statements
 */
export class Input extends ASTNode {
  /** @hidden */
  public variable: SymbolPrimitive;
  /** @hidden */
  public message: Expression;

  constructor(
    message: Expression,
    variable: SymbolPrimitive,
    loc?: SourceLocation,
  ) {
    super(loc);
    this.message = message;
    this.variable = variable;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitInput);
  }
  public toJSON(): SerializeNode {
    return {
      type: "Input",
      message: this.message.toJSON(),
      variable: this.variable.toJSON(),
    };
  }
}
