import type { Expression } from "../../globals/expressions.js";
import type { SerializeNode, SourceLocation } from "../../globals/generics.js";
import { ASTNode } from "../../globals/generics.js";
import type { SymbolPrimitive } from "../../globals/primitives.js";
import type { Visitor } from "../../visitor/index.js";
import type { Implement } from "./expressions.js";

/**
 * Represents an object definition or a singleton object.
 *
 * @example
 * object pepita { ... }
 * @category OOP
 */
export class Object extends ASTNode {
  /** @hidden */
  public expression: Expression;
  /** @hidden */
  public identifier: SymbolPrimitive;
  /** @hidden */
  public extendsSymbol?: SymbolPrimitive;
  /** @hidden */
  public extendsArgs?: Expression[];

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
    return this.dispatchVisit(visitor, visitor.visitObject);
  }
  public toJSON(): SerializeNode {
    return {
      type: "Object",
      identifier: this.identifier.toJSON(),
      expression: this.expression.toJSON(),
      extendsSymbol:
        this.extendsSymbol != null ? this.extendsSymbol.toJSON() : undefined,
      extendsArgs:
        this.extendsArgs != null
          ? this.extendsArgs.map((a) => a.toJSON())
          : undefined,
    };
  }
}

/**
 * Represents a class definition, a blueprint for objects.
 *
 * @example
 * class Bird inherits Animal { ... }
 * @category OOP
 */
export class Class extends ASTNode {
  /** @hidden */
  public expression: Expression;
  /** @hidden */
  public implementsNode: Implement | undefined;
  /** @hidden */
  public extendsSymbol: SymbolPrimitive | undefined;
  /** @hidden */
  public identifier: SymbolPrimitive;
  /** @hidden */
  public includes: SymbolPrimitive[];

  constructor(
    identifier: SymbolPrimitive,
    extendsSymbol: SymbolPrimitive | undefined,
    implementsNode: Implement | undefined,
    includes: SymbolPrimitive[],
    expression: Expression,
    loc?: SourceLocation,
  ) {
    super(loc);
    this.identifier = identifier;
    this.extendsSymbol = extendsSymbol;
    this.implementsNode = implementsNode;
    this.includes = includes;
    this.expression = expression;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitClass);
  }
  public toJSON(): SerializeNode {
    return {
      type: "Class",
      identifier: this.identifier.toJSON(),
      extends: this.extendsSymbol?.toJSON(),
      implements: this.implementsNode?.toJSON(),
      includes: this.includes.map((s) => s.toJSON()),
      expression: this.expression.toJSON(),
    };
  }
}

/**
 * Represents an interface or protocol definition.
 * @category OOP
 */
export class Interface extends ASTNode {
  /** @hidden */
  public expression: Expression;
  /** @hidden */
  public extendsSymbol: SymbolPrimitive[];
  /** @hidden */
  public identifier: SymbolPrimitive;

  constructor(
    identifier: SymbolPrimitive,
    extendsSymbol: SymbolPrimitive[],
    expression: Expression,
    loc?: SourceLocation,
  ) {
    super(loc);
    this.identifier = identifier;
    this.extendsSymbol = extendsSymbol;
    this.expression = expression;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitInterface);
  }
  public toJSON(): SerializeNode {
    return {
      type: "Interface",
      identifier: this.identifier.toJSON(),
      extends: this.extendsSymbol.map((symbol) => symbol.toJSON()),
      expression: this.expression.toJSON(),
    };
  }
}
