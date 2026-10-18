import type { Visitor } from "../../visitor/index.js";
import type { SerializeNode, SourceLocation } from "../generics.js";
import { ASTNode } from "../generics.js";
import type { Constraint } from "./constraints.js";
import type { Type } from "./type.js";

/**
 * Represents a list type (e.g., [Int]).
 * @category Types
 */
export class ListType extends ASTNode {
  /** @hidden */
  public constraints: Constraint[];
  /** @hidden */
  public values: Type;

  constructor(values: Type, constraints: Constraint[], loc?: SourceLocation) {
    super(loc);
    this.values = values;
    this.constraints = constraints;
  }

  accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitListType);
  }
  toString(): string {
    return `[${this.values.toString()}]`;
  }
  toJSON(): SerializeNode {
    return {
      type: "ListType",
      values: this.values.toJSON(),
      constraints: this.constraints.map((c) => c.toJSON()),
    };
  }
}
/**
 * Represents a tuple type (e.g., (Int, Bool)).
 * @category Types
 */
export class TupleType extends ASTNode {
  /** @hidden */
  public constraints: Constraint[];
  /** @hidden */
  public values: Type[];

  constructor(values: Type[], constraints: Constraint[], loc?: SourceLocation) {
    super(loc);
    this.values = values;
    this.constraints = constraints;
  }
  accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitTupleType);
  }
  toString(): string {
    return `(${this.values.map((t) => t.toString()).join(", ")})`;
  }
  toJSON(): SerializeNode {
    return {
      type: "TupleType",
      values: this.values.map((val) => val.toJSON()),
      constraints: this.constraints.map((c) => c.toJSON()),
    };
  }
}
