import type { Visitor } from "../../visitor/index.js";
import type { SerializeNode, SourceLocation } from "../generics.js";
import { ASTNode } from "../generics.js";
import type { Constraint } from "./constraints.js";
import { ParameterizedType } from "./constraints.js";
import type { Type } from "./type.js";

/**
 * Represents a basic named type (e.g., Int, Bool).
 * @category Types
 */
export class SimpleType extends ASTNode {
  /** @hidden */
  public constraints: Constraint[];
  /** @hidden */
  public value: string;

  constructor(value: string, constraints: Constraint[], loc?: SourceLocation) {
    super(loc);
    this.value = value;
    this.constraints = constraints;
  }
  accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitSimpleType);
  }
  toString(): string {
    return this.value;
  }
  toJSON(): SerializeNode {
    return {
      type: "SimpleType",
      value: this.value,
      constraints: this.constraints.map((c) => c.toJSON()),
    };
  }
}
/**
 * Represents a type variable (e.g., 'a), used in polymorphic types.
 * @category Types
 */
export class TypeVar extends ASTNode {
  /** @hidden */
  public constraints: Constraint[];
  /** @hidden */
  public value: string;

  constructor(value: string, constraints: Constraint[], loc?: SourceLocation) {
    super(loc);
    this.value = value;
    this.constraints = constraints;
  }
  accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitTypeVar);
  }
  toString(): string {
    return this.value;
  }
  toJSON(): SerializeNode {
    return {
      type: "TypeVar",
      value: this.value,
      constraints: this.constraints.map((c) => c.toJSON()),
    };
  }
}
/**
 * Represents the application of a type constructor to arguments (e.g., List Int).
 * @category Types
 */
export class TypeApplication extends ASTNode {
  /** @hidden */
  public argument: Type;
  /** @hidden */
  public functionType: Type;

  constructor(functionType: Type, argument: Type, loc?: SourceLocation) {
    super(loc);
    this.functionType = functionType;
    this.argument = argument;
  }
  accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitTypeApplication);
  }
  toString(): string {
    const func = this.functionType.toString();
    let arg = this.argument.toString();
    if (
      this.argument instanceof TypeApplication ||
      this.argument instanceof ParameterizedType
    ) {
      arg = `(${arg})`;
    }
    return `${func} ${arg}`;
  }
  toJSON(): SerializeNode {
    return {
      type: "TypeApplication",
      function: this.functionType.toJSON(),
      argument: this.argument.toJSON(),
    };
  }
}
