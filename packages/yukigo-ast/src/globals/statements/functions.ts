import type { Visitor } from "../../visitor/index.js";
import type { SerializeNode, SourceLocation } from "../generics.js";
import { ASTNode } from "../generics.js";
import type { Pattern } from "../patterns.js";
import type { SymbolPrimitive } from "../primitives.js";
import type { Return } from "./conditionals.js";
import type { Sequence } from "./variables.js";

/**
 * Represents the body of an Equation that does not have guards.
 * Most languages match the body of its equations to it.
 * @example
 * f x = x + 2
 * // The body is the `x + 2` part
 * @example
 * function f(x) {
 *    return x + 2;
 * }
 * @category Declarations
 */
export class UnguardedBody extends ASTNode {
  /** @hidden */
  public sequence: Sequence;

  constructor(sequence: Sequence, loc?: SourceLocation) {
    super(loc);
    this.sequence = sequence;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitUnguardedBody);
  }
  public toJSON(): SerializeNode {
    return {
      type: "UnguardedBody",
      sequence: this.sequence.toJSON(),
    };
  }
}

/**
 * A body implemented by the language package rather than in the language.
 * `name` is the key of its native implementation. Without one, a method is
 * looked up as `Class.method` and a function by its own name.
 */
export class NativeBody extends ASTNode {
  /** @hidden */
  public name?: string;

  constructor(loc?: SourceLocation, name?: string) {
    super(loc);
    this.name = name;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitNativeBody);
  }
  public toJSON(): SerializeNode {
    return {
      type: "NativeBody",
      ...(this.name === undefined ? {} : { name: this.name }),
    };
  }
}

export type Body = UnguardedBody | NativeBody;

/**
 * Represents one Equation with its arguments and body. Allows for overloading and pattern matching.
 * You may define the return statement to access it more easily.
 *
 * @example
 * add 0 y = y
 * add x y = x + y
 * @category Declarations
 */
export class Equation extends ASTNode {
  /** @hidden */
  public patterns: Pattern[];
  /** @hidden */
  public body: Body;
  /** @hidden */
  public returnExpr?: Return;
  constructor(
    patterns: Pattern[],
    body: Body,
    returnExpr?: Return,
    loc?: SourceLocation,
  ) {
    super(loc);
    this.patterns = patterns;
    this.body = body;
    this.returnExpr = returnExpr;
  }
  /** @hidden */
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitEquation);
  }
  /** @hidden */
  public toJSON(): SerializeNode {
    return {
      type: "Equation",
      patterns: this.patterns.map((pattern) => pattern.toJSON()),
      body: this.body.toJSON(),
      return: this.returnExpr?.toJSON(),
    };
  }
}

/**
 * Functional / Imperative programming function declaration.
 * It is is composed by an identifier and one or more equations
 * @example
 * int foo (int bar) {
 *    return bar;
 * }
 * @example
 * def foo(bar):
 *    return bar
 * @category Declarations
 */
export class Function extends ASTNode {
  /** @hidden */
  public equations: Equation[];
  /** @hidden */
  public identifier: SymbolPrimitive;

  constructor(
    identifier: SymbolPrimitive,
    equations: Equation[],
    loc?: SourceLocation,
  ) {
    super(loc);
    this.identifier = identifier;
    this.equations = equations;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitFunction);
  }
  public toJSON(): SerializeNode {
    return {
      type: "Function",
      identifier: this.identifier.toJSON(),
      equations: this.equations.map((eq) => eq.toJSON()),
    };
  }
}
