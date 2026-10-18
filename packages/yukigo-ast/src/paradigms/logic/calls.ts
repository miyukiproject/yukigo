import type { Expression } from "../../globals/expressions.js";
import type { SerializeNode, SourceLocation } from "../../globals/generics.js";
import { ASTNode } from "../../globals/generics.js";
import type { Pattern } from "../../globals/patterns.js";
import type { SymbolPrimitive } from "../../globals/primitives.js";
import type { Visitor } from "../../visitor/index.js";

/**
 * Represents a call to a predicate or goal.
 * @category Logic
 */
export class Call extends ASTNode {
  /** @hidden */
  public args: Expression[];
  /** @hidden */
  public callee: SymbolPrimitive;

  constructor(
    callee: SymbolPrimitive,
    args: Expression[],
    loc?: SourceLocation,
  ) {
    super(loc);
    this.callee = callee;
    this.args = args;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitCall);
  }
  public toJSON(): SerializeNode {
    return {
      type: "Call",
      callee: this.callee.toJSON(),
      patterns: this.args.map((p) => p.toJSON()),
    };
  }
}

/**
 * Represents an existential quantification.
 * @category Logic
 */
export class Exist extends ASTNode {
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
    return this.dispatchVisit(visitor, visitor.visitExist);
  }
  public toJSON(): SerializeNode {
    return {
      type: "Exist",
      identifier: this.identifier.toJSON(),
      patterns: this.patterns.map((p) => p.toJSON()),
    };
  }
}

/**
 * Represents a single goal within a logical rule or query.
 * @category Logic
 */
export class Goal extends ASTNode {
  /** @hidden */
  public args: Pattern[];
  /** @hidden */
  public identifier: SymbolPrimitive;

  constructor(
    identifier: SymbolPrimitive,
    args: Pattern[],
    loc?: SourceLocation,
  ) {
    super(loc);
    this.identifier = identifier;
    this.args = args;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitGoal);
  }
  public toJSON(): SerializeNode {
    return {
      type: "Goal",
      identifier: this.identifier.toJSON(),
      arguments: this.args.map((arg) => arg.toJSON()),
    };
  }
}
