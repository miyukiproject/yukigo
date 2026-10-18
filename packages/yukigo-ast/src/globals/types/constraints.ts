import type { Visitor } from "../../visitor/index.js";
import type { SerializeNode, SourceLocation } from "../generics.js";
import { ASTNode } from "../generics.js";
import type { Type } from "./type.js";

/**
 * Represents a type constraint or class constraint (e.g., Eq a).
 *
 * @example
 * (Eq a) => a -> a -> Bool
 * @category Types
 */
export class Constraint extends ASTNode {
  /** @hidden */
  public parameters: Type[];
  /** @hidden */
  public name: string;

  constructor(name: string, parameters: Type[], loc?: SourceLocation) {
    super(loc);
    this.name = name;
    this.parameters = parameters;
  }
  accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitConstraint);
  }
  toJSON(): SerializeNode {
    return {
      type: "Constraint",
      name: this.name,
      parameters: this.parameters.map((p) => p.toJSON()),
    };
  }
  toString(): string {
    const params = this.parameters.map((p) => p.toString()).join(" ");
    return params === "" ? this.name : `${this.name} ${params}`;
  }
}

/**
 * Represents a type that accepts type parameters.
 * @category Types
 */
export class ParameterizedType extends ASTNode {
  /** @hidden */
  public constraints: Constraint[];
  /** @hidden */
  public returnType: Type;
  /** @hidden */
  public inputs: Type[];

  constructor(
    inputs: Type[],
    returnType: Type,
    constraints: Constraint[],
    loc?: SourceLocation,
  ) {
    super(loc);
    this.inputs = inputs;
    this.returnType = returnType;
    this.constraints = constraints;
  }
  accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitParameterizedType);
  }
  toString(): string {
    const inputs = this.inputs.map((t) => {
      const str = t.toString();
      return t instanceof ParameterizedType ? `(${str})` : str;
    });
    const ret = this.returnType.toString();
    const signature = [...inputs, ret].join(" -> ");

    if (this.constraints.length > 0) {
      const constraints = this.constraints.map((c) => c.toString()).join(", ");
      const context =
        this.constraints.length > 1 ? `(${constraints})` : constraints;
      return `${context} => ${signature}`;
    }
    return signature;
  }
  toJSON(): SerializeNode {
    return {
      type: "ParameterizedType",
      inputs: this.inputs.map((p) => p.toJSON()),
      return: this.returnType.toJSON(),
      constraints: this.constraints.map((p) => p.toJSON()),
    };
  }
}
/**
 * Represents a type qualified by a context of constraints.
 * @category Types
 */
export class ConstrainedType extends ASTNode {
  /** @hidden */
  public constraints: Constraint[];

  constructor(constraints: Constraint[], loc?: SourceLocation) {
    super(loc);
    this.constraints = constraints;
  }
  accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitConstrainedType);
  }
  toJSON(): SerializeNode {
    return {
      type: "ConstrainedType",
      constraints: this.constraints.map((p) => p.toJSON()),
    };
  }

  toString(): string {
    return this.constraints.map((c) => c.toString()).join(", ");
  }
}
