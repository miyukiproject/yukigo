import type { Visitor } from "../../visitor/index.js";
import { ArgsPattern } from "./base.js";

/**
 * Represents a pattern matching a function application or constructor with arguments.
 * @category Patterns
 */
export class ApplicationPattern extends ArgsPattern {
  protected get jsonType(): "ApplicationPattern" {
    return "ApplicationPattern";
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitApplicationPattern);
  }
  public toString(): string {
    const constr = this.identifier.value;
    const args = this.args.map((pat) => pat.toString()).join(" ");
    return `${constr} ${args}`;
  }
}

/**
 * Represents a pattern matching a functor or compound term.
 * @category Patterns
 */
export class FunctorPattern extends ArgsPattern {
  protected get jsonType(): "FunctorPattern" {
    return "FunctorPattern";
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitFunctorPattern);
  }
  public toString(): string {
    const constr = this.identifier.value;
    const args = this.args.map((pat) => pat.toString()).join(" ");
    return `${constr} ${args}`;
  }
}

/**
 * Represents a pattern matching a specific data constructor.
 *
 * @example
 * safeDiv (Just x) y = x / y
 * @category Patterns
 */
export class ConstructorPattern extends ArgsPattern {
  protected get jsonType(): "ConstructorPattern" {
    return "ConstructorPattern";
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitConstructorPattern);
  }
  public toString(): string {
    const constr = this.identifier.value;
    const args = this.args.map((pat) => pat.toString()).join(" ");
    return `${constr} ${args}`;
  }
}
