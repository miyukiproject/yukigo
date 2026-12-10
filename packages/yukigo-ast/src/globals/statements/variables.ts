import type { Visitor } from "../../visitor/index.js";
import type { Expression } from "../expressions/expression.js";
import type { SerializeNode, SourceLocation } from "../generics.js";
import { ASTNode } from "../generics.js";
import type { SymbolPrimitive } from "../primitives.js";
import type { Type } from "../types.js";
import type { Statement } from "./statement.js";

/**
 * Represents a variable usage or reference in an expression.
 * @category Expressions
 */
export class Variable extends ASTNode {
  /** @hidden */
  public variableType?: Type;
  /** @hidden */
  public expression: Expression;
  /** @hidden */
  public identifier: SymbolPrimitive;
  /** Whether the variable can be reassigned after its declaration. */
  public constant: boolean;

  constructor(
    identifier: SymbolPrimitive,
    expression: Expression,
    variableType?: Type,
    loc?: SourceLocation,
    constant = false,
  ) {
    super(loc);
    this.identifier = identifier;
    this.expression = expression;
    this.variableType = variableType;
    this.constant = constant;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitVariable);
  }
  public toJSON(): SerializeNode {
    return {
      type: "Variable",
      identifier: this.identifier.toJSON(),
      expression: this.expression.toJSON(),
      variableType: this.variableType?.toJSON(),
      ...(this.constant && { constant: true }),
    };
  }
}

/**
 * Represents an assignment operation, binding a value to a variable.
 *
 * @example
 * count = count + 1
 * @category Statements
 */
export class Assignment extends ASTNode {
  /** @hidden */
  public expression: Expression;
  /** @hidden */
  public identifier: SymbolPrimitive;

  constructor(
    identifier: SymbolPrimitive,
    expression: Expression,
    loc?: SourceLocation,
  ) {
    super(loc);
    this.identifier = identifier;
    this.expression = expression;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitAssignment);
  }
  public toJSON(): SerializeNode {
    return {
      type: "Assignment",
      identifier: this.identifier.toJSON(),
      expression: this.expression.toJSON(),
    };
  }
}

/**
 * Represents a sequence of statements executed in order.
 * @category Statements
 */
export class Sequence extends ASTNode {
  /** @hidden */
  public statements: Statement[];
  /**
   * Whether the sequence is a block with its own scope: what it declares ends
   * with it, as `{ }` in Java, C or Wollok. The language's syntax decides.
   */
  public opensScope: boolean;

  constructor(statements: Statement[], loc?: SourceLocation, opensScope: boolean = false) {
    super(loc);
    this.statements = statements;
    this.opensScope = opensScope;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitSequence);
  }
  public toJSON(): SerializeNode {
    return {
      type: "Sequence",
      statements: this.statements.map((stmt) => stmt.toJSON()),
      ...(this.opensScope && { opensScope: true }),
    };
  }
}
