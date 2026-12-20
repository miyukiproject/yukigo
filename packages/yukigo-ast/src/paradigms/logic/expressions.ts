import type { Expression } from "../../globals/expressions.js";
import type { SerializeNode, SourceLocation } from "../../globals/generics.js";
import { ASTNode } from "../../globals/generics.js";
import type { Pattern } from "../../globals/patterns.js";
import type { SymbolPrimitive } from "../../globals/primitives.js";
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
 * A logic variable in a term position (Prolog's `X`). A language's syntax
 * tells it apart from an atom, so the core never guesses which a name is.
 * @category Logic
 */
export class LogicVariable extends ASTNode {
  /** @hidden */
  public identifier: SymbolPrimitive;

  constructor(identifier: SymbolPrimitive, loc?: SourceLocation) {
    super(loc);
    this.identifier = identifier;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitLogicVariable);
  }
  public toJSON(): SerializeNode {
    return { type: "LogicVariable", identifier: this.identifier.toJSON() };
  }
}

/**
 * Builds a compound term in a term position (Prolog's `point(1, 2)` or
 * `1 + 2` as an argument of `=`). In a goal position the same text is an
 * `Exist`.
 * @category Logic
 */
export class FunctorExpression extends ASTNode {
  /** @hidden */
  public identifier: SymbolPrimitive;
  /** @hidden */
  public args: Expression[];

  constructor(identifier: SymbolPrimitive, args: Expression[], loc?: SourceLocation) {
    super(loc);
    this.identifier = identifier;
    this.args = args;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitFunctorExpression);
  }
  public toJSON(): SerializeNode {
    return {
      type: "FunctorExpression",
      identifier: this.identifier.toJSON(),
      args: this.args.map((arg) => arg.toJSON()),
    };
  }
}

/**
 * A disjunction of goals: it holds when one of its alternatives does, tried
 * in order (Prolog's `;`). Each alternative is a goal or a `Sequence`.
 * @category Logic
 */
export class Disjunction extends ASTNode {
  /** @hidden */
  public alternatives: Expression[];

  constructor(alternatives: Expression[], loc?: SourceLocation) {
    super(loc);
    this.alternatives = alternatives;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitDisjunction);
  }
  public toJSON(): SerializeNode {
    return {
      type: "Disjunction",
      alternatives: this.alternatives.map((alternative) => alternative.toJSON()),
    };
  }
}

/**
 * A cut: it holds once and discards the other choices of the clause it is in,
 * up to the call of the clause's predicate (Prolog's `!`).
 * @category Logic
 */
export class Cut extends ASTNode {
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitCut);
  }
  public toJSON(): SerializeNode {
    return { type: "Cut" };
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
