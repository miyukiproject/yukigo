import type { Expression } from "../../globals/expressions.js";
import type { SerializeNode, SourceLocation } from "../../globals/generics.js";
import { ASTNode } from "../../globals/generics.js";
import type { Pattern } from "../../globals/patterns.js";
import type { Primitive, SymbolPrimitive } from "../../globals/primitives.js";
import type { Equation } from "../../globals/statements.js";
import type { Visitor } from "../../visitor/index.js";

export type Clause = Rule | Fact | Query | Primitive;

/**
 * Represents a logic programming rule (Head :- Body).
 *
 * @example
 * grandparent(X, Z) :- parent(X, Y), parent(Y, Z).
 * @category Logic
 */
export class Rule extends ASTNode {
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
    return this.dispatchVisit(visitor, visitor.visitRule);
  }
  public toJSON(): SerializeNode {
    return {
      type: "Rule",
      identifier: this.identifier.toJSON(),
      equations: this.equations.map((expr) => expr.toJSON()),
    };
  }
}

/**
 * Represents a fact, a rule with no body (always true).
 *
 * @example
 * human(socrates).
 * @category Logic
 */
export class Fact extends ASTNode {
  /** @hidden */
  public patterns: Pattern[];
  /** @hidden */
  public identifier: SymbolPrimitive;

  constructor(
    identifier: SymbolPrimitive,
    patterns: Pattern[],
    loc?: SourceLocation,
  ) {
    super(loc);
    this.identifier = identifier;
    this.patterns = patterns;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitFact);
  }
  public toJSON(): SerializeNode {
    return {
      type: "Fact",
      identifier: this.identifier.toJSON(),
      patterns: this.patterns.map((p) => p.toJSON()),
    };
  }
}

/**
 * Represents a query or goal to be proven.
 *
 * @example
 * ?- human(X).
 * @category Logic
 */
export class Query extends ASTNode {
  /** @hidden */
  public expressions: Expression[];

  constructor(expressions: Expression[], loc?: SourceLocation) {
    super(loc);
    this.expressions = expressions;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitQuery);
  }
  public toJSON(): SerializeNode {
    return {
      type: "Query",
      expressions: this.expressions.map((expr) => expr.toJSON()),
    };
  }
}
