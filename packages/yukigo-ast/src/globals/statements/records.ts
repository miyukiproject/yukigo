import type { Visitor } from "../../visitor/index.js";
import type { SerializeNode, SourceLocation } from "../generics.js";
import { ASTNode } from "../generics.js";
import type { SymbolPrimitive } from "../primitives.js";
import type { Type } from "../types.js";

/**
 * Generic field in a Record statement.
 * The name can be undefined to support positional-only Records
 * @example
 * ... { name :: String }
 * @category Declarations
 */
export class Field extends ASTNode {
  /** @hidden */
  public value: Type;
  /** @hidden */
  public name: SymbolPrimitive | undefined;

  constructor(
    name: SymbolPrimitive | undefined,
    value: Type,
    loc?: SourceLocation,
  ) {
    super(loc);
    this.name = name;
    this.value = value;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitField);
  }
  public toJSON(): SerializeNode {
    return {
      type: "Field",
      name: this.name?.toJSON(),
      value: this.value.toJSON(),
    };
  }
}

/**
 * Generic constructor node.
 * Holds an array of Field nodes.
 * @example
 * data Record = Constructor { field :: String }
 * @category Declarations
 */
export class Constructor extends ASTNode {
  /** @hidden */
  public fields: Field[];
  /** @hidden */
  public name: SymbolPrimitive;

  constructor(name: SymbolPrimitive, fields: Field[], loc?: SourceLocation) {
    super(loc);
    this.name = name;
    this.fields = fields;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitConstructor);
  }
  public toJSON(): SerializeNode {
    return {
      type: "Constructor",
      name: this.name.toJSON(),
      fields: this.fields.map((f) => f.toJSON()),
    };
  }
}

/**
 * Generic Record statement node.
 * @example
 * data Record = Constructor { field :: String }
 * data PositionalRecord = Constructor String String
 * @category Declarations
 */
export class Record extends ASTNode {
  /** @hidden */
  public deriving?: SymbolPrimitive[];
  /** @hidden */
  public contents: Constructor[];
  /** @hidden */
  public name: SymbolPrimitive;
  /** The type's parameters, as in `data Maybe a`. */
  public parameters: SymbolPrimitive[] = [];

  constructor(
    name: SymbolPrimitive,
    contents: Constructor[],
    deriving?: SymbolPrimitive[],
    loc?: SourceLocation,
  ) {
    super(loc);
    this.name = name;
    this.contents = contents;
    this.deriving = deriving;
  }
  /** Sets the type's parameters. */
  public withParameters(parameters: SymbolPrimitive[]): this {
    this.parameters = parameters;
    return this;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitRecord);
  }
  public toJSON(): SerializeNode {
    return {
      type: "Record",
      name: this.name.toJSON(),
      parameters: this.parameters.map((p) => p.toJSON()),
      contents: this.contents.map((constructor) => constructor.toJSON()),
      deriving: this.deriving?.map((d) => d.toJSON()),
    };
  }
}
