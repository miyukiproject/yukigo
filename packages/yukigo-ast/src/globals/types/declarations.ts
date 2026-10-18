import type { Visitor } from "../../visitor/index.js";
import type { Expression } from "../expressions/expression.js";
import type { SerializeNode, SourceLocation } from "../generics.js";
import { ASTNode } from "../generics.js";
import type { SymbolPrimitive } from "../primitives.js";
import type { Type } from "./type.js";

/**
 * Represents a type alias definition, giving a new name to an existing type.
 *
 * @example
 * type String = [Char]
 * @category Types
 */
export class TypeAlias extends ASTNode {
  /** @hidden */
  public value: Type;
  /** @hidden */
  public variables: string[];
  /** @hidden */
  public identifier: SymbolPrimitive;

  constructor(
    identifier: SymbolPrimitive,
    variables: string[],
    value: Type,
    loc?: SourceLocation,
  ) {
    super(loc);
    this.identifier = identifier;
    this.variables = variables;
    this.value = value;
  }
  accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitTypeAlias);
  }
  toJSON(): SerializeNode {
    return {
      type: "TypeAlias",
      identifier: this.identifier.toJSON(),
      variables: this.variables,
      value: this.value.toJSON(),
    };
  }
}

/**
 * Represents an explicit type signature declaration for a function or variable.
 *
 * @example
 * add :: Int -> Int -> Int
 * @category Types
 */
export class TypeSignature extends ASTNode {
  /** @hidden */
  public body: Type;
  /** @hidden */
  public identifier: SymbolPrimitive;

  constructor(identifier: SymbolPrimitive, body: Type, loc?: SourceLocation) {
    super(loc);
    this.identifier = identifier;
    this.body = body;
  }
  accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitTypeSignature);
  }
  toJSON(): SerializeNode {
    return {
      type: "TypeSignature",
      identifier: this.identifier.toJSON(),
      body: this.body.toJSON(),
    };
  }
}
/**
 * Represents an explicit type casting or annotation expression.
 * @category Types
 */
export class TypeCast extends ASTNode {
  /** @hidden */
  public body: Type;
  /** @hidden */
  public expression: Expression;

  constructor(expression: Expression, body: Type, loc?: SourceLocation) {
    super(loc);
    this.expression = expression;
    this.body = body;
  }
  accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitTypeCast);
  }
  toJSON(): SerializeNode {
    return {
      type: "TypeCast",
      expression: this.expression.toJSON(),
      body: this.body.toJSON(),
    };
  }
}
