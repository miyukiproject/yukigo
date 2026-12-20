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
/**
 * Who can reach a member: only code of the class that declares it
 * (`private`), or also of its subclasses (`protected`). Unset is public.
 */
export type Visibility = "private" | "protected";

export class Method extends ASTNode {
  /** @hidden */
  public equations: Equation[];
  /** @hidden */
  public identifier: SymbolPrimitive;
  /** @hidden */
  public isAbstract: boolean;
  /**
   * Whether the method belongs to the class, not to its instances (Java and
   * JS `static`, Python `@classmethod` and `@staticmethod`, Ruby `def self.m`).
   */
  public isStatic: boolean;
  /** Who can send it. Unset is public. */
  public visibility?: Visibility;
  /**
   * Which overload it is, when the language overloads by parameter type:
   * text the language chooses (Java's erased parameter types, `"(int,String)"`)
   * and the core only compares. Unset: the overload of its arity.
   */
  public signature?: string;
  constructor(
    identifier: SymbolPrimitive,
    equations: Equation[],
    loc?: SourceLocation,
    isAbstract: boolean = false,
    isStatic: boolean = false,
    visibility?: Visibility,
    signature?: string,
  ) {
    super(loc);
    this.identifier = identifier;
    this.equations = equations;
    this.isAbstract = isAbstract;
    this.isStatic = isStatic;
    this.visibility = visibility;
    this.signature = signature;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitMethod);
  }
  public toJSON(): SerializeNode {
    return {
      type: "Method",
      identifier: this.identifier.toJSON(),
      equations: this.equations.map((eq) => eq.toJSON()),
      ...(this.isStatic && { isStatic: true }),
      ...(this.visibility && { visibility: this.visibility }),
      ...(this.signature !== undefined && { signature: this.signature }),
    };
  }
}

/**
 * What runs when an object is created, with the arguments given to `new`.
 * A class or object may declare several, at most one per arity. Not to be
 * confused with `Constructor`, a data constructor of a record.
 *
 * @example
 * constructor(x, y) { this.x = x }   // JavaScript
 * method initialize() { energy = 10 } // Wollok
 * @category OOP
 */
export class ObjectConstructor extends ASTNode {
  /** @hidden */
  public equations: Equation[];
  /** The language's name for it ("initialize", "__init__"), for messages and native keys. */
  public identifier: SymbolPrimitive | undefined;
  /**
   * Which overload it is, when the language overloads by parameter type:
   * text the language chooses (Java's erased parameter types, `"(int,String)"`)
   * and the core only compares. Unset: the overload of its arity.
   */
  public signature?: string;
  constructor(
    equations: Equation[],
    identifier?: SymbolPrimitive,
    loc?: SourceLocation,
    signature?: string,
  ) {
    super(loc);
    this.equations = equations;
    this.identifier = identifier;
    this.signature = signature;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitObjectConstructor);
  }
  public toJSON(): SerializeNode {
    return {
      type: "ObjectConstructor",
      ...(this.identifier && { identifier: this.identifier.toJSON() }),
      equations: this.equations.map((eq) => eq.toJSON()),
      ...(this.signature !== undefined && { signature: this.signature }),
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
  /** Who can read and assign it from outside `self`. Unset is public. */
  public visibility?: Visibility;
  /** Whether it belongs to the class itself (a static field) rather than to each instance. */
  public isStatic: boolean;

  constructor(
    identifier: SymbolPrimitive,
    expression: Expression,
    loc?: SourceLocation,
    constant = false,
    visibility?: Visibility,
    isStatic = false,
  ) {
    super(loc);
    this.identifier = identifier;
    this.expression = expression;
    this.constant = constant;
    this.visibility = visibility;
    this.isStatic = isStatic;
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
      ...(this.visibility && { visibility: this.visibility }),
      ...(this.isStatic && { isStatic: true }),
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
