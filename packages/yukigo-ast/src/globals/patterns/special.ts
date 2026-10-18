import type { Visitor } from "../../visitor/index.js";
import type { SerializeNode, SourceLocation } from "../generics.js";
import type { Type } from "../types.js";
import { BasePattern } from "./base.js";
import type { Pattern } from "./pattern.js";

/**
 * Represents a wildcard pattern (_), which matches anything and discards the value.
 *
 * @example
 * const _ x = x
 * @category Patterns
 */
export class WildcardPattern extends BasePattern {
  protected get jsonType(): "WildcardPattern" {
    return "WildcardPattern";
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitWildcardPattern);
  }
  public toJSON(): SerializeNode {
    return {
      type: "WildcardPattern",
      name: "_",
    };
  }
  public toString(): string {
    return "_";
  }
}

/**
 * Represents a pattern matching a value by its type.
 * @category Patterns
 */
export class TypePattern extends BasePattern {
  protected get jsonType(): "TypePattern" {
    return "TypePattern";
  }
  /** @hidden */
  public targetType: Type;
  /** @hidden */
  public innerPattern?: Pattern;

  constructor(targetType: Type, innerPattern?: Pattern, loc?: SourceLocation) {
    super(loc);
    this.targetType = targetType;
    this.innerPattern = innerPattern;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitTypePattern);
  }
  public toJSON(): SerializeNode {
    return {
      type: "TypePattern",
      targetType: this.targetType.toJSON(),
      innerPattern: this.innerPattern?.toJSON(),
    };
  }
  public toString(): string {
    const typeStr = this.targetType.toString();
    return this.innerPattern != null
      ? `(${typeStr} ${this.innerPattern.toString()})`
      : typeStr;
  }
}
