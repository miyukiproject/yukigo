import type { Visitor } from "../../visitor/index.js";
import type { SerializeNode, SourceLocation } from "../generics.js";
import { ASTNode } from "../generics.js";
import type { SymbolPrimitive } from "../primitives.js";
import type { Expression } from "./expression.js";

/**
 * Represent tuples - generic non-uniform fixed-size collection of elements
 *
 * @example
 * (1, "Hello", true)
 * @category Expressions
 */
export class TupleExpression extends ASTNode {
  /** @hidden */
  public elements: Expression[];

  constructor(elements: Expression[], loc?: SourceLocation) {
    super(loc);
    this.elements = elements;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitTupleExpr);
  }
  public toJSON(): SerializeNode {
    return {
      type: "TupleExpression",
      elements: this.elements.map((expr) => expr.toJSON()),
    };
  }
}

/**
 * A set literal: its elements without duplicates, under the language's
 * equality, in the order they first appear.
 *
 * @example
 * #{1, 2, 3}
 * @category Expressions
 */
export class SetPrimitive extends ASTNode {
  /** @hidden */
  public elements: Expression[];

  constructor(elements: Expression[], loc?: SourceLocation) {
    super(loc);
    this.elements = elements;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitSetPrimitive);
  }
  public toJSON(): SerializeNode {
    return {
      type: "SetPrimitive",
      elements: this.elements.map((expr) => expr.toJSON()),
    };
  }
}

/**
 * A map literal: keys, compared with the language's equality, and their
 * values. A repeated key keeps its last value.
 *
 * @example
 * {"a": 1, "b": 2}
 * @category Expressions
 */
export class MapPrimitive extends ASTNode {
  /** @hidden */
  public entries: Array<[Expression, Expression]>;

  constructor(entries: Array<[Expression, Expression]>, loc?: SourceLocation) {
    super(loc);
    this.entries = entries;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitMapPrimitive);
  }
  public toJSON(): SerializeNode {
    return {
      type: "MapPrimitive",
      entries: this.entries.map(([key, value]) => [key.toJSON(), value.toJSON()]),
    };
  }
}

/**
 * Cons expression, represent a concatenation of a head and a tail
 * @example
 * f = x : xs
 * @category Expressions
 */
export class ConsExpression extends ASTNode {
  /** @hidden */
  public tail: Expression;
  /** @hidden */
  public head: Expression;

  constructor(head: Expression, tail: Expression, loc?: SourceLocation) {
    super(loc);
    this.head = head;
    this.tail = tail;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitConsExpr);
  }
  public toJSON(): SerializeNode {
    return {
      type: "ConsExpression",
      head: this.head.toJSON(),
      tail: this.tail.toJSON(),
    };
  }
}

/**
 * ListComprehension when the for expression is a yield.
 * Scala's for comprehensions, Erlang's and Haskell's list comprehensions
 * @example
 * m = [ f x | x <- [1, 2, 3, 4] ]
 * @category Expressions
 */
export class ListComprehension extends ASTNode {
  /** @hidden */
  public generators: Array<Generator | Expression>;
  /** @hidden */
  public projection: Expression;

  constructor(
    projection: Expression,
    generators: Array<Generator | Expression>,
    loc?: SourceLocation
  ) {
    super(loc);
    this.projection = projection;
    this.generators = generators;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitListComprehension);
  }
  public toJSON(): SerializeNode {
    return {
      type: "ListComprehension",
      projection: this.projection.toJSON(),
      generators: this.generators.map((gen) => gen.toJSON()),
    };
  }
}

/**
 * Generator represents patterns like "Just m <- ms" or "x <- [1,2,3]"
 * @example
 * x <- [1, 2, 3, 4]
 * @category Declarations
 */
export class Generator extends ASTNode {
  /** @hidden */
  public expression: Expression;
  /** @hidden */
  public variable: SymbolPrimitive;

  constructor(
    variable: SymbolPrimitive,
    expression: Expression,
    loc?: SourceLocation
  ) {
    super(loc);
    this.variable = variable;
    this.expression = expression;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitGenerator);
  }
  public toJSON(): SerializeNode {
    return {
      type: "Generator",
      variable: this.variable.toJSON(),
      expression: this.expression.toJSON(),
    };
  }
}

/**
 * RangeExpression represents when a list is given by comprehension in a defined range
 * @example
 * (1..10)
 * @example
 * (1, 2..10)
 * @example
 * (1..)
 * @category Expressions
 */
export class RangeExpression extends ASTNode {
  /** @hidden */
  public step?: Expression;
  /** @hidden */
  public end?: Expression;
  /** @hidden */
  public start: Expression;

  constructor(
    start: Expression,
    end?: Expression, // undefined for infinite ranges like [0..]
    step?: Expression, // for [start, second .. end] syntax
    loc?: SourceLocation
  ) {
    super(loc);
    this.start = start;
    this.end = end;
    this.step = step;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitRangeExpression);
  }
  public toJSON(): SerializeNode {
    return {
      type: "RangeExpression",
      start: this.start.toJSON(),
      end: this.end?.toJSON(),
      step: this.step?.toJSON(),
    };
  }
}
