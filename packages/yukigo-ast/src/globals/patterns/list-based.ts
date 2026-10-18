import type { Visitor } from "../../visitor/index.js";
import { ListBasedPattern } from "./base.js";

/**
 * Represents a pattern matching a tuple structure.
 * @category Patterns
 */
export class TuplePattern extends ListBasedPattern {
  protected get jsonType(): "TuplePattern" {
    return "TuplePattern";
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitTuplePattern);
  }
  public toString(): string {
    return `(${this.elements.map((e) => e.toString()).join(", ")})`;
  }
}

/**
 * Represents a pattern matching a list structure.
 *
 * @example
 * sum (x:xs) = x + sum xs
 * @category Patterns
 */
export class ListPattern extends ListBasedPattern {
  protected get jsonType(): "ListPattern" {
    return "ListPattern";
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitListPattern);
  }
  public toString(): string {
    const { elements } = this;
    if (elements.length === 0) {
      return "[]";
    }

    return `[${this.elements.map((e) => e.toString()).join(", ")}]`;
  }
}

/**
 * Represents a union of patterns, matching if any of the sub-patterns match.
 * @category Patterns
 */
export class UnionPattern extends ListBasedPattern {
  protected get jsonType(): "UnionPattern" {
    return "UnionPattern";
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitUnionPattern);
  }
  public toString(): string {
    const inner = this.elements.map((pat) => pat.toString()).join(" | ");
    return `(${inner})`;
  }
}
