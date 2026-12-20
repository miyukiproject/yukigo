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
  /** Mixins of the object, in lookup order: the first one is consulted first. */
  public includes: SymbolPrimitive[] = [];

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
      includes: this.includes.map((s) => s.toJSON()),
    };
  }
}

/**
 * Options for constructing a {@link Class}.
 * @category OOP
 */
export interface ClassOptions {
  /** The class name. */
  identifier: SymbolPrimitive;
  /** The optional superclass name. */
  extendsSymbol?: SymbolPrimitive;
  /** The interfaces this class implements. Defaults to an empty list. */
  implementsNodes?: Implement[];
  /** The mixins included by this class. Defaults to an empty list. */
  includes?: SymbolPrimitive[];
  /** For a member class, whether its instances belong to an instance of the enclosing class. */
  inner?: boolean;
  /** The class body. */
  expression: Expression;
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
  /** The interfaces it implements, for inspections: what it inherits comes from `includes`. */
  public implementsNodes: Implement[];
  /** @hidden */
  public extendsSymbol: SymbolPrimitive | undefined;
  /** @hidden */
  public identifier: SymbolPrimitive;
  /** Mixins of the class, in lookup order: the first one is consulted first. */
  public includes: SymbolPrimitive[];
  /**
   * For a class declared among another class's members: whether each of its
   * instances belongs to an instance of the enclosing class, whose fields and
   * methods it reaches (Java's inner classes). False: a static member class.
   */
  public inner: boolean;

  constructor(options: ClassOptions, loc?: SourceLocation) {
    super(loc);
    this.identifier = options.identifier;
    this.extendsSymbol = options.extendsSymbol;
    this.implementsNodes = options.implementsNodes ?? [];
    this.includes = options.includes ?? [];
    this.inner = options.inner ?? false;
    this.expression = options.expression;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitClass);
  }
  public toJSON(): SerializeNode {
    return {
      type: "Class",
      identifier: this.identifier.toJSON(),
      extends: this.extendsSymbol?.toJSON(),
      implements: this.implementsNodes.map((node) => node.toJSON()),
      includes: this.includes.map((s) => s.toJSON()),
      ...(this.inner && { inner: true }),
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
