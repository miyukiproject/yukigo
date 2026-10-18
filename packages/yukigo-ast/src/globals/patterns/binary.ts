import type { Visitor } from "../../visitor/index.js";
import { BinaryPattern } from "./base.js";

/**
 * Represents an alias pattern (e.g., x@pat), binding the whole value to a name while matching inner patterns.
 *
 * @example
 * f p@(x, y) = ...
 * @category Patterns
 */
export class AsPattern extends BinaryPattern {
  protected get jsonType(): "AsPattern" {
    return "AsPattern";
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitAsPattern);
  }
  public toString(): string {
    const alias = this.left.toString();
    const pattern = this.right.toString();
    return `${alias}@${pattern}`;
  }
}

/**
 * Represents a pattern matching the head and tail of a list (x:xs).
 * @category Patterns
 */
export class ConsPattern extends BinaryPattern {
  protected get jsonType(): "ConsPattern" {
    return "ConsPattern";
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitConsPattern);
  }
  public toString(): string {
    const head = this.left.toString();
    const tail = this.right.toString();
    return `(${head}:${tail})`;
  }
}
