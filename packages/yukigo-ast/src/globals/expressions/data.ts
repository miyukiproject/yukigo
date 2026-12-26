import type { Visitor } from "../../visitor/index.js";
import type { SerializeNode, SourceLocation } from "../generics.js";
import { ASTNode } from "../generics.js";
import type { SymbolPrimitive } from "../primitives.js";
import type { Sequence } from "../statements.js";
import type { Expression } from "./expression.js";

/**
 * Fields of a data expression representations
 * @category Expressions
 */
export class FieldExpression extends ASTNode {
  /** @hidden */
  public expression: Expression;
  /** @hidden */
  public name: SymbolPrimitive;

  constructor(
    name: SymbolPrimitive,
    expression: Expression,
    loc?: SourceLocation
  ) {
    super(loc);
    this.name = name;
    this.expression = expression;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitFieldExpr);
  }
  public toJSON(): SerializeNode {
    return {
      type: "FieldExpression",
      name: this.name.toJSON(),
      expression: this.expression.toJSON(),
    };
  }
}

/**
 * Data expression, used to construct Records
 * @example
 * f = DataName { fieldName = 2 }
 * @category Expressions
 */
export class DataExpression extends ASTNode {
  /** @hidden */
  public contents: FieldExpression[];
  /** @hidden */
  public name: SymbolPrimitive;

  constructor(
    name: SymbolPrimitive,
    contents: FieldExpression[],
    loc?: SourceLocation
  ) {
    super(loc);
    this.name = name;
    this.contents = contents;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitDataExpr);
  }
  public toJSON(): SerializeNode {
    return {
      type: "DataExpression",
      name: this.name.toJSON(),
      contents: this.contents.map((expr) => expr.toJSON()),
    };
  }
}

/**
 * A copy of a data value with some of its fields changed
 * @example
 * moved p = p { x = 0 }
 * @category Expressions
 */
export class RecordUpdate extends ASTNode {
  /** @hidden */
  public contents: FieldExpression[];
  /** @hidden */
  public expression: Expression;

  constructor(
    expression: Expression,
    contents: FieldExpression[],
    loc?: SourceLocation
  ) {
    super(loc);
    this.expression = expression;
    this.contents = contents;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitRecordUpdate);
  }
  public toJSON(): SerializeNode {
    return {
      type: "RecordUpdate",
      expression: this.expression.toJSON(),
      contents: this.contents.map((expr) => expr.toJSON()),
    };
  }
}

/**
 * Represent let...in expressions normally used in Haskell
 * @example
 * f = let x = 2 in x * 4
 * @category Expressions
 */
export class LetInExpression extends ASTNode {
  /** @hidden */
  public expression: Expression;
  /** @hidden */
  public declarations: Sequence;

  constructor(
    declarations: Sequence,
    expression: Expression,
    loc?: SourceLocation
  ) {
    super(loc);
    this.declarations = declarations;
    this.expression = expression;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitLetInExpr);
  }
  public toJSON(): SerializeNode {
    return {
      type: "LetInExpression",
      declarations: this.declarations.toJSON(),
      expression: this.expression.toJSON(),
    };
  }
}

export class NamedArgument extends ASTNode {
  public identifier: SymbolPrimitive;
  public expression: Expression;
  constructor(
    identifier: SymbolPrimitive,
    expression: Expression,
    loc?: SourceLocation
  ) {
    super(loc);
    this.identifier = identifier;
    this.expression = expression;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitNamedArgument);
  }
  public toJSON(): SerializeNode {
    return {
      type: "NamedArgument",
      identifier: this.identifier.toJSON(),
      expression: this.expression.toJSON(),
    };
  }
}
