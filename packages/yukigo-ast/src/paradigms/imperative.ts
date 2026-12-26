import type { Expression } from "../globals/expressions.js";
import type { SerializeNode, SourceLocation } from "../globals/generics.js";
import { ASTNode } from "../globals/generics.js";
import type { SymbolPrimitive } from "../globals/primitives.js";
import type { Sequence, Equation, Variable } from "../globals/statements.js";
import type { Visitor } from "../visitor/index.js";

/**
 * Represents the main entry point of a program.
 * @category Declarations
 */
export class EntryPoint extends ASTNode {
  /** @hidden */
  public expression: Sequence;
  /** @hidden */
  public identifier: SymbolPrimitive;

  constructor(
    identifier: SymbolPrimitive,
    expression: Sequence,
    loc?: SourceLocation
  ) {
    super(loc);
    this.identifier = identifier;
    this.expression = expression;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitEntryPoint);
  }
  public toJSON(): SerializeNode {
    return {
      type: "EntryPoint",
      identifier: this.identifier.toJSON(),
      expression: this.expression.toJSON(),
    };
  }
}

/**
 * Represents a procedure definition, typically a function without a return value.
 * @category Declarations
 */
export class Procedure extends ASTNode {
  /** @hidden */
  public equations: Equation[];
  /** @hidden */
  public identifier: SymbolPrimitive;

  constructor(
    identifier: SymbolPrimitive,
    equations: Equation[],
    loc?: SourceLocation
  ) {
    super(loc);
    this.identifier = identifier;
    this.equations = equations;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitProcedure);
  }
  public toJSON(): SerializeNode {
    return {
      type: "Procedure",
      identifier: this.identifier.toJSON(),
      equations: this.equations.map((eq) => eq.toJSON()),
    };
  }
}

/**
 * Represents a definition of a structured data type (struct).
 * @category Declarations
 */
export class Structure extends ASTNode {
  /** @hidden */
  public elements: Array<Variable | Structure>;
  /** @hidden */
  public identifier: SymbolPrimitive;

  constructor(
    identifier: SymbolPrimitive,
    elements: Array<Variable | Structure>,
    loc?: SourceLocation
  ) {
    super();
    this.identifier = identifier;
    this.elements = elements;
    this.loc = loc;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitStructure);
  }
  public toJSON(): SerializeNode {
    return {
      type: "Structure",
      identifier: this.identifier.toJSON(),
      expressions: this.elements.map((elem) => elem.toJSON()),
    };
  }
}

/**
 * Represents an enumeration type definition.
 * @category Declarations
 */
export class Enumeration extends ASTNode {
  /** @hidden */
  public contents: SymbolPrimitive[];
  /** @hidden */
  public identifier: SymbolPrimitive;

  constructor(
    identifier: SymbolPrimitive,
    contents: SymbolPrimitive[],
    loc?: SourceLocation
  ) {
    super(loc);
    this.identifier = identifier;
    this.contents = contents;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitEnumeration);
  }
  public toJSON(): SerializeNode {
    return {
      type: "Enumeration",
      identifier: this.identifier.toJSON(),
      expressions: this.contents.map((c) => c.toJSON()),
    };
  }
}

/**
 * Represents a while loop control structure.
 *
 * @example
 * while (x > 0) { ... }
 * @category Statements
 */
export class While extends ASTNode {
  /** @hidden */
  public body: Expression;
  /** @hidden */
  public condition: Expression;
  /** The name `break` and `continue` use to target this statement, when the language has labels. */
  public label?: SymbolPrimitive;

  constructor(condition: Expression, body: Expression, loc?: SourceLocation, label?: SymbolPrimitive) {
    super(loc);
    this.condition = condition;
    this.body = body;
    this.label = label;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitWhile);
  }
  public toJSON(): SerializeNode {
    return {
      type: "While",
      condition: this.condition.toJSON(),
      body: this.body.toJSON(),
      ...(this.label && { label: this.label.toJSON() }),
    };
  }
}
/**
 * Represents a repeat-until loop control structure.
 * @category Statements
 */
export class Repeat extends ASTNode {
  /** @hidden */
  public body: Expression;
  /** @hidden */
  public count: Expression;
  /** The name `break` and `continue` use to target this statement, when the language has labels. */
  public label?: SymbolPrimitive;

  constructor(count: Expression, body: Expression, loc?: SourceLocation, label?: SymbolPrimitive) {
    super(loc);
    this.count = count;
    this.body = body;
    this.label = label;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitRepeat);
  }
  public toJSON(): SerializeNode {
    return {
      type: "Repeat",
      count: this.count.toJSON(),
      body: this.body.toJSON(),
      ...(this.label && { label: this.label.toJSON() }),
    };
  }
}

/**
 * Options for constructing a {@link ForLoop}.
 * @category Statements
 */
export interface ForLoopOptions {
  /** The loop initialization expression. */
  initialization: Expression;
  /** The loop continuation condition. */
  condition: Expression;
  /** The expression evaluated after each iteration. */
  update: Expression;
  /** The loop body. */
  body: Expression;
  /** The loop's label, when the language has labels. */
  label?: SymbolPrimitive;
}

/**
 * Represents a C-style or range-based for loop.
 * @category Statements
 */
export class ForLoop extends ASTNode {
  /** @hidden */
  public body: Expression;
  /** @hidden */
  public update: Expression;
  /** @hidden */
  public condition: Expression;
  /** @hidden */
  public initialization: Expression;
  /** The name `break` and `continue` use to target this statement, when the language has labels. */
  public label?: SymbolPrimitive;

  constructor(options: ForLoopOptions, loc?: SourceLocation) {
    super(loc);
    this.initialization = options.initialization;
    this.condition = options.condition;
    this.update = options.update;
    this.body = options.body;
    this.label = options.label;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitForLoop);
  }
  public toJSON(): SerializeNode {
    return {
      type: "ForLoop",
      initialization: this.initialization.toJSON(),
      condition: this.condition.toJSON(),
      update: this.update.toJSON(),
      body: this.body.toJSON(),
      ...(this.label && { label: this.label.toJSON() }),
    };
  }
}
