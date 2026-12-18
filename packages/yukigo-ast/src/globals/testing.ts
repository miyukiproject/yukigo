import type { Visitor } from "../visitor/index.js";
import type { Expression } from "./expressions.js";
import type { SerializeNode, SourceLocation } from "./generics.js";
import { ASTNode } from "./generics.js";
import type { Pattern } from "./patterns.js";
import type { Sequence } from "./statements.js";

/**
 * A group of tests. `setup` runs before each test of the group, and of its
 * nested groups, after the setup of any enclosing group: JUnit's
 * `@BeforeEach`, hspec's `before`, a Wollok `describe`'s `initialize`.
 */
export class TestGroup extends ASTNode {
  public name: Expression;
  public group: Sequence;
  public setup?: Sequence;
  constructor(
    name: Expression,
    group: Sequence,
    loc?: SourceLocation,
    setup?: Sequence,
  ) {
    super(loc);
    this.name = name;
    this.group = group;
    this.setup = setup;
  }

  accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitTestGroup);
  }
  toJSON(): SerializeNode {
    return {
      type: "TestGroup",
      name: this.name,
      group: this.group,
      ...(this.setup === undefined ? {} : { setup: this.setup }),
    };
  }
}
export class Test extends ASTNode {
  public name: Expression;
  public body: Sequence;
  public args: Pattern[];
  constructor(name: Expression, body: Sequence, args: Pattern[] = [], loc?: SourceLocation) {
    super(loc);
    this.name = name;
    this.body = body;
    this.args = args;
  }

  accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitTest);
  }
  toJSON(): SerializeNode {
    return {
      type: "Test",
      name: this.name,
      body: this.body,
      args: this.args,
    };
  }
}

export type Assertion = Truth | Equality | Failure;

export class Assert extends ASTNode {
  public negated: Expression;
  public body: Assertion;
  constructor(negated: Expression, body: Assertion, loc?: SourceLocation) {
    super(loc);
    this.negated = negated;
    this.body = body;
  }

  accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitAssert);
  }
  toJSON(): SerializeNode {
    return {
      type: "Assert",
      negated: this.negated,
      body: this.body,
    };
  }
}

export class Truth extends ASTNode {
  public body: Expression;
  constructor(body: Expression, loc?: SourceLocation) {
    super(loc);
    this.body = body;
  }

  accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitTruth);
  }
  toJSON(): SerializeNode {
    return {
      type: "Truth",
      body: this.body,
    };
  }
}
export class Equality extends ASTNode {
  public expected: Expression;
  public value: Expression;
  constructor(expected: Expression, value: Expression, loc?: SourceLocation) {
    super(loc);
    this.expected = expected;
    this.value = value;
  }

  accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitEquality);
  }
  toJSON(): SerializeNode {
    return {
      type: "Equality",
      expected: this.expected,
      value: this.value,
    };
  }
}

/**
 * Asserts that evaluating `func` raises. `message`, unless nil, must be
 * contained in the error's text; `pattern`, if given, must match the raised
 * value as a `catch` pattern would (a `TypePattern` checks its type).
 */
export class Failure extends ASTNode {
  public func: Expression;
  public message: Expression;
  public pattern?: Pattern;
  constructor(func: Expression, message: Expression, loc?: SourceLocation, pattern?: Pattern) {
    super(loc);
    this.func = func;
    this.message = message;
    this.pattern = pattern;
  }

  accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitFailure);
  }
  toJSON(): SerializeNode {
    return {
      type: "Failure",
      func: this.func,
      message: this.message,
      ...(this.pattern !== undefined && { pattern: this.pattern.toJSON() }),
    };
  }
}
