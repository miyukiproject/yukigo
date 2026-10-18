import type { Expression } from "../../globals/expressions.js";
import type { SerializeNode, SourceLocation } from "../../globals/generics.js";
import { ASTNode } from "../../globals/generics.js";
import type { Pattern } from "../../globals/patterns.js";
import type { Visitor } from "../../visitor/index.js";

/**
 * Represents logical negation or failure-as-negation.
 * @category Logic
 */
export class Not extends ASTNode {
  /** @hidden */
  public expression: Expression;

  constructor(expression: Expression, loc?: SourceLocation) {
    super(loc);
    this.expression = expression;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitNot);
  }
  public toJSON(): SerializeNode {
    return {
      type: "Not",
      expression: this.expression.toJSON(),
    };
  }
}
/**
 * Represents a higher-order predicate finding all solutions (e.g., findall/3).
 * @category Logic
 */
export class Findall extends ASTNode {
  /** @hidden */
  public bag: Pattern;
  /** @hidden */
  public goal: Expression;
  /** @hidden */
  public template: Pattern;

  constructor(
    template: Pattern,
    goal: Expression,
    bag: Pattern,
    loc?: SourceLocation,
  ) {
    super(loc);
    this.template = template;
    this.goal = goal;
    this.bag = bag;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitFindall);
  }
  public toJSON(): SerializeNode {
    return {
      type: "Findall",
      template: this.template.toJSON(),
      goal: this.goal.toJSON(),
      bag: this.bag.toJSON(),
    };
  }
}
/**
 * Represents a universal quantification or forall predicate.
 * @category Logic
 */
export class Forall extends ASTNode {
  /** @hidden */
  public action: Expression;
  /** @hidden */
  public condition: Expression;

  constructor(condition: Expression, action: Expression, loc?: SourceLocation) {
    super(loc);
    this.condition = condition;
    this.action = action;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitForall);
  }
  public toJSON(): SerializeNode {
    return {
      type: "Forall",
      condition: this.condition.toJSON(),
      action: this.action.toJSON(),
    };
  }
}

/**
 * Represents a logical constraint or guard that must evaluate to true.
 * Unlike a Goal/Call, this delegates to the expression evaluator rather
 * than the predicate resolution engine.
 *
 * @example
 * baz(X) :- X > 4.  // "X > 4" is the Constraint
 * @category Logic
 */
export class LogicConstraint extends ASTNode {
  /** @hidden */
  public expression: Expression;

  constructor(expression: Expression, loc?: SourceLocation) {
    super(loc);
    this.expression = expression;
  }

  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitLogicConstraint);
  }

  public toJSON(): SerializeNode {
    return {
      type: "LogicConstraint",
      expression: this.expression.toJSON(),
    };
  }
}
