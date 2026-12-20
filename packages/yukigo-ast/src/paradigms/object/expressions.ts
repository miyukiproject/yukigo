import type { Expression } from "../../globals/expressions.js";
import type { SerializeNode, SourceLocation } from "../../globals/generics.js";
import { ASTNode } from "../../globals/generics.js";
import type { SymbolPrimitive } from "../../globals/primitives.js";
import type { Visitor } from "../../visitor/index.js";

/**
 * Represents a message send or method invocation on an object.
 *
 * @example
 * pepita.fly(10)
 * @category OOP
 */
export class Send extends ASTNode {
  /** @hidden */
  public args: Expression[];
  /** @hidden */
  public selector: SymbolPrimitive;
  /** @hidden */
  public receiver: Expression;
  /**
   * The overload it calls, as the language chose it: see `Method.signature`.
   * Unset: by arity. Set after construction.
   */
  public signature?: string;
  /** @hidden */
  constructor(
    receiver: Expression,
    selector: SymbolPrimitive,
    args: Expression[],
    loc?: SourceLocation,
  ) {
    super(loc);
    this.receiver = receiver;
    this.selector = selector;
    this.args = args;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitSend);
  }
  public toJSON(): SerializeNode {
    return {
      type: "Send",
      receiver: this.receiver.toJSON(),
      selector: this.selector.toJSON(),
      arguments: this.args.map((arg) => arg.toJSON()),
      ...(this.signature !== undefined && { signature: this.signature }),
    };
  }
}

/**
 * Reads a field of any object, or a method of it as a value bound to it.
 * Assigning one is an `AssignOperation` whose left side is a `FieldAccess`.
 *
 * @example
 * other.x
 * @category OOP
 */
export class FieldAccess extends ASTNode {
  /** @hidden */
  public receiver: Expression;
  /** @hidden */
  public name: SymbolPrimitive;
  constructor(receiver: Expression, name: SymbolPrimitive, loc?: SourceLocation) {
    super(loc);
    this.receiver = receiver;
    this.name = name;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitFieldAccess);
  }
  public toJSON(): SerializeNode {
    return { type: "FieldAccess", receiver: this.receiver.toJSON(), name: this.name.toJSON() };
  }
}

/**
 * Represents the instantiation of a class.
 *
 * @example
 * new Bird()
 * @category OOP
 */
export class New extends ASTNode {
  /** @hidden */
  public args: Expression[];
  /** @hidden */
  public identifier: SymbolPrimitive;
  /** The overload it calls, as the language chose it: see `Method.signature`. Unset: by arity. */
  public signature?: string;
  /**
   * Where the class is looked up: among the member classes of a class
   * (`new A.B()`), or of an object's class, which becomes the new instance's
   * enclosing instance (Java's `a.new B()`). Unset: by name, in scope.
   * Like `signature`, set after construction.
   */
  public qualifier?: Expression;

  constructor(identifier: SymbolPrimitive, args: Expression[], loc?: SourceLocation) {
    super(loc);
    this.identifier = identifier;
    this.args = args;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitNew);
  }
  public toJSON(): SerializeNode {
    return {
      type: "New",
      identifier: this.identifier.toJSON(),
      arguments: this.args.map((arg) => arg.toJSON()),
      ...(this.signature !== undefined && { signature: this.signature }),
      ...(this.qualifier !== undefined && { qualifier: this.qualifier.toJSON() }),
    };
  }
}

/**
 * Represents an implementation clause for an interface.
 * @category OOP
 */
export class Implement extends ASTNode {
  /** @hidden */
  public identifier: SymbolPrimitive;

  constructor(identifier: SymbolPrimitive, loc?: SourceLocation) {
    super(loc);
    this.identifier = identifier;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitImplement);
  }
  public toJSON(): SerializeNode {
    return {
      type: "Implement",
      identifier: this.identifier.toJSON(),
    };
  }
}

/**
 * Represents a reference to the current object instance (self/this).
 * @category OOP
 */
export class Self extends ASTNode {
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitSelf);
  }
  public toJSON(): SerializeNode {
    return {
      type: "Self",
    };
  }
}
/**
 * Represents a reference to the superclass or parent object.
 * @category OOP
 */
export class Super extends ASTNode {
  /** @hidden */
  public args: Expression[];
  /** The overload it calls, as the language chose it: see `Method.signature`. Unset: by arity. */
  public signature?: string;
  constructor(args: Expression[], loc?: SourceLocation, signature?: string) {
    super(loc);
    this.args = args;
    this.signature = signature;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitSuper);
  }
  public toJSON(): SerializeNode {
    return {
      type: "Super",
      args: this.args,
      ...(this.signature !== undefined && { signature: this.signature }),
    };
  }
}

/**
 * The enclosing instance of the running inner-class instance: the one of
 * class `className`, walking outward (Java's `A.this`), or the nearest one.
 * @category OOP
 */
export class OuterSelf extends ASTNode {
  /** The enclosing class whose instance it reads. Unset: the nearest enclosing instance. */
  public className?: SymbolPrimitive;
  constructor(className?: SymbolPrimitive, loc?: SourceLocation) {
    super(loc);
    this.className = className;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitOuterSelf);
  }
  public toJSON(): SerializeNode {
    return { type: "OuterSelf", ...(this.className !== undefined && { className: this.className.toJSON() }) };
  }
}
