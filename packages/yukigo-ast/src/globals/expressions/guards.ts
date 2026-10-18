import type { Visitor } from "../../visitor/index.js";
import type { SerializeNode, SourceLocation } from "../generics.js";
import { ASTNode } from "../generics.js";
import type { Expression } from "./expression.js";

/**
 * Otherwise used as the default case in GuardBody
 * @example
 * f x
 *  | x == 2 = 16
 *  | otherwise = x * 8
 * @category Declarations
 */
export class Otherwise extends ASTNode {
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitOtherwise);
  }
  public toJSON(): SerializeNode {
    return {
      type: "Otherwise",
    };
  }
}

export class GuardedExpression extends ASTNode {
  public guards: Guard[];

  constructor(guards: Guard[], loc?: SourceLocation) {
    super(loc);
    this.guards = guards;
  }

  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitGuardedExpression);
  }

  public toJSON(): SerializeNode {
    return {
      type: "GuardedExpression",
      guards: this.guards.map((g) => g.toJSON()),
    };
  }
}

export class Guard extends ASTNode {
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
    return this.dispatchVisit(visitor, visitor.visitGuard);
  }
  public toJSON(): SerializeNode {
    return {
      type: "Guard",
      condition: this.condition.toJSON(),
      body: this.body.toJSON(),
    };
  }
}
