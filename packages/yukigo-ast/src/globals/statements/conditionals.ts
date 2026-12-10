import type { Visitor } from "../../visitor/index.js";
import type { Expression } from "../expressions/expression.js";
import type { SerializeNode, SourceLocation } from "../generics.js";
import { ASTNode } from "../generics.js";
import type { SymbolPrimitive } from "../primitives.js";
import { NilPrimitive } from "../primitives.js";

/**
 * Generic conditional If statements.
 * Nested `else if` need to be desugared into `else { if ... }`
 * @example
 * if (condition) { ... } else { ... }
 * @category Expressions
 */
export class If extends ASTNode {
  /** @hidden */
  public elseExpr: Expression;
  /** @hidden */
  public then: Expression;
  /** @hidden */
  public condition: Expression;

  constructor(
    condition: Expression,
    then: Expression,
    elseExpr: Expression,
    loc?: SourceLocation,
  ) {
    super(loc);
    this.condition = condition;
    this.then = then;
    this.elseExpr = elseExpr;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitIf);
  }
  public toJSON(): SerializeNode {
    return {
      type: "If",
      condition: this.condition.toJSON(),
      then: this.then.toJSON(),
      else: this.elseExpr.toJSON(),
    };
  }
}

/**
 * Generic return statement.
 * @example
 * // In Haskell
 * f x = x * 2
 * // The parser takes the body and uses it as a Return
 * @example
 * function f(x) {
 *    return x * 2 // The node holds this expression
 * }
 * @category Statements
 */
export class Return extends ASTNode {
  /** @hidden */
  public body?: Expression;

  constructor(body: Expression = new NilPrimitive(null), loc?: SourceLocation) {
    super(loc);
    this.body = body;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitReturn);
  }
  public toJSON(): SerializeNode {
    return {
      type: "Return",
      body: this.body?.toJSON(),
    };
  }
}

/**
 * Represents a case expression, selecting a branch based on pattern matching against a value.
 *
 * @example
 * case x of
 *   [] -> 0
 *   (x:xs) -> 1 + length xs
 * @category Expressions
 */
export class Case extends ASTNode {
  /** @hidden */
  public body: Expression;
  /** @hidden */
  public condition: Expression;

  constructor(condition: Expression, body: Expression, loc?: SourceLocation) {
    super(loc);
    this.condition = condition;
    this.body = body;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitCase);
  }
  public toJSON(): SerializeNode {
    return {
      type: "Case",
      condition: this.condition.toJSON(),
      body: this.body.toJSON(),
    };
  }
}
/**
 * Represents a switch statement, selecting execution paths based on value equality.
 * @category Expressions
 */
export class Switch extends ASTNode {
  /** @hidden */
  public defaultExpr?: Expression;
  /** @hidden */
  public cases: Case[];
  /** @hidden */
  public value: Expression;
  /**
   * Whether a matching case falls through to the cases after it until a
   * `break`, as in C, C++, Java and JS. The language's syntax decides.
   */
  public fallthrough: boolean;
  /** The name `break` and `continue` use to target this statement, when the language has labels. */
  public label?: SymbolPrimitive;

  constructor(
    value: Expression,
    cases: Case[],
    defaultExpr?: Expression,
    loc?: SourceLocation,
    fallthrough: boolean = false,
    label?: SymbolPrimitive,
  ) {
    super(loc);
    this.value = value;
    this.cases = cases;
    this.defaultExpr = defaultExpr;
    this.fallthrough = fallthrough;
    this.label = label;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitSwitch);
  }
  public toJSON(): SerializeNode {
    return {
      type: "Switch",
      value: this.value.toJSON(),
      cases: this.cases.map((caseVal) => ({
        condition: caseVal.condition.toJSON(),
        body: caseVal.body.toJSON(),
      })),
      default: this.defaultExpr?.toJSON(),
      ...(this.fallthrough && { fallthrough: true }),
      ...(this.label && { label: this.label.toJSON() }),
    };
  }
}
