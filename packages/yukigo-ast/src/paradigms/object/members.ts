import type { Expression } from "../../globals/expressions.js";
import type { SerializeNode, SourceLocation } from "../../globals/generics.js";
import { ASTNode } from "../../globals/generics.js";
import type { Operator } from "../../globals/operators.js";
import type { SymbolPrimitive } from "../../globals/primitives.js";
import type { Equation } from "../../globals/statements.js";
import type { Visitor } from "../../visitor/index.js";

/**
 * Represents a method definition within a class or object.
 *
 * @example
 * method exhaust() {
 *    energy -= 5
 * }
 * @category OOP
 */
export class Method extends ASTNode {
  /** @hidden */
  public equations: Equation[];
  /** @hidden */
  public identifier: SymbolPrimitive;
  /** @hidden */
  public isAbstract: boolean;
  constructor(
    identifier: SymbolPrimitive,
    equations: Equation[],
    loc?: SourceLocation,
    isAbstract: boolean = false,
  ) {
    super(loc);
    this.identifier = identifier;
    this.equations = equations;
    this.isAbstract = isAbstract;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitMethod);
  }
  public toJSON(): SerializeNode {
    return {
      type: "Method",
      identifier: this.identifier.toJSON(),
      equations: this.equations.map((eq) => eq.toJSON()),
    };
  }
}

/**
 * Represents an attribute or instance variable of an object.
 * @category OOP
 */
export class Attribute extends ASTNode {
  /** @hidden */
  public expression: Expression;
  /** @hidden */
  public identifier: SymbolPrimitive;
  /** Whether the attribute can be reassigned after its initialization. */
  public constant: boolean;

  constructor(
    identifier: SymbolPrimitive,
    expression: Expression,
    loc?: SourceLocation,
    constant = false,
  ) {
    super(loc);
    this.identifier = identifier;
    this.expression = expression;
    this.constant = constant;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitAttribute);
  }
  public toJSON(): SerializeNode {
    return {
      type: "Attribute",
      identifier: this.identifier.toJSON(),
      expression: this.expression.toJSON(),
      ...(this.constant && { constant: true }),
    };
  }
}

/**
 * Declaration of custom primitive operators - also known as operator overriding.
 * @category OOP
 * @example
 * def ==(other)
 * end
 * def hash
 * end

 */
export class PrimitiveMethod extends ASTNode {
  public operator: Operator;
  public equations: Equation[];
  constructor(operator: Operator, equations: Equation[], loc: SourceLocation) {
    super(loc);
    this.operator = operator;
    this.equations = equations;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitPrimitiveMethod);
  }
  public toJSON(): SerializeNode {
    return {
      type: "PrimitiveMethod",
      operator: this.operator,
      equations: this.equations,
    };
  }
}
