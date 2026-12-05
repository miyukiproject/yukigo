import type { Visitor } from "../../visitor/index.js";
import type { ListPrimitive, Primitive, SymbolPrimitive } from "../primitives.js";
import { NamedPattern } from "./base.js";

/**
 * Represents a pattern that matches any value and binds it to a variable.
 *
 * @example
 * map (\x -> x + 1)
 * @category Patterns
 */
export class VariablePattern extends NamedPattern<SymbolPrimitive> {
  protected get jsonType(): "VariablePattern" {
    return "VariablePattern";
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitVariablePattern);
  }
  public toString(): string {
    return this.name.value;
  }
}

/**
 * Any primitive that can appear as a literal pattern (every primitive except lists).
 */
export type LiteralPrimitive = Exclude<Primitive, ListPrimitive>;

/**
 * Represents a pattern that matches an exact literal value.
 * @category Patterns
 */
export class LiteralPattern extends NamedPattern<LiteralPrimitive> {
  protected get jsonType(): "LiteralPattern" {
    return "LiteralPattern";
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitLiteralPattern);
  }
  public toString(): string {
    const { name } = this;
    return String(name.value);
  }
}
