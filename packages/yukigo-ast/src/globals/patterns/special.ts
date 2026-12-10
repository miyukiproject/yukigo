import type { Visitor } from "../../visitor/index.js";
import type { SerializeNode, SourceLocation } from "../generics.js";
import type { Expression } from "../expressions.js";
import type { SymbolPrimitive } from "../primitives.js";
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

/**
 * The last parameter of an equation that binds the remaining arguments, as a
 * list (empty when there are none).
 *
 * @example
 * static int count(int... xs)
 * @category Patterns
 */
export class RestPattern extends BasePattern {
  protected get jsonType(): "RestPattern" {
    return "RestPattern";
  }
  /** @hidden */
  public name: SymbolPrimitive;

  constructor(name: SymbolPrimitive, loc?: SourceLocation) {
    super(loc);
    this.name = name;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitRestPattern);
  }
  public toJSON(): SerializeNode {
    return { type: "RestPattern", name: this.name.toJSON() };
  }
  public toString(): string {
    return `${this.name.value}...`;
  }
}

/**
 * A parameter that may be left out of a call: then `value` is evaluated, at
 * call time, with the parameters before it bound, and matched by `pattern`.
 *
 * @example
 * def f(a, b=2)
 * @category Patterns
 */
export class DefaultPattern extends BasePattern {
  protected get jsonType(): "DefaultPattern" {
    return "DefaultPattern";
  }
  /** @hidden */
  public pattern: Pattern;
  /** @hidden */
  public value: Expression;

  constructor(pattern: Pattern, value: Expression, loc?: SourceLocation) {
    super(loc);
    this.pattern = pattern;
    this.value = value;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitDefaultPattern);
  }
  public toJSON(): SerializeNode {
    return { type: "DefaultPattern", pattern: this.pattern.toJSON(), value: this.value.toJSON() };
  }
  public toString(): string {
    return `${this.pattern.toString()}=${String(this.value)}`;
  }
}
