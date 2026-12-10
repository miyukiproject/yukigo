import type { SerializeNode, SourceLocation } from "../generics.js";
import { ASTNode } from "../generics.js";
import type { Primitive, SymbolPrimitive } from "../primitives.js";
import type { Pattern } from "./pattern.js";

type NamedPatternKind = "VariablePattern" | "LiteralPattern";
type ArgsPatternKind =
  | "ApplicationPattern"
  | "FunctorPattern"
  | "ConstructorPattern";
type ListBasedPatternKind = "TuplePattern" | "ListPattern" | "UnionPattern";
type BinaryPatternKind = "AsPattern" | "ConsPattern";

type YukigoPattern =
  | NamedPatternKind
  | ArgsPatternKind
  | ListBasedPatternKind
  | BinaryPatternKind
  | "WildcardPattern"
  | "TypePattern"
  | "RestPattern"
  | "DefaultPattern";

export abstract class BasePattern extends ASTNode {
  protected abstract get jsonType(): YukigoPattern;
  public abstract toString(): string;
}

export abstract class NamedPattern<
  T extends Primitive | SymbolPrimitive,
> extends BasePattern {
  public name: T;
  constructor(name: T, loc?: SourceLocation) {
    super(loc);
    this.name = name;
  }
  protected abstract get jsonType(): NamedPatternKind;
  public abstract toString(): string;
  public toJSON(): SerializeNode {
    return {
      type: this.jsonType,
      name: this.name.toJSON(),
    };
  }
}
export abstract class ArgsPattern extends BasePattern {
  /** @hidden */
  public identifier: SymbolPrimitive;
  /** @hidden */
  public args: Pattern[];
  constructor(
    identifier: SymbolPrimitive,
    args: Pattern[],
    loc?: SourceLocation,
  ) {
    super(loc);
    this.identifier = identifier;
    this.args = args;
  }
  protected abstract get jsonType(): ArgsPatternKind;
  public abstract toString(): string;
  public toJSON(): SerializeNode {
    return {
      type: this.jsonType,
      identifier: this.identifier.toJSON(),
      args: this.args.map((arg) => arg.toJSON()),
    };
  }
}
export abstract class ListBasedPattern extends BasePattern {
  /** @hidden */
  public elements: Pattern[];
  constructor(elements: Pattern[], loc?: SourceLocation) {
    super(loc);
    this.elements = elements;
  }
  protected abstract get jsonType(): ListBasedPatternKind;
  public abstract toString(): string;
  public toJSON(): SerializeNode {
    return {
      type: this.jsonType,
      elements: this.elements.map((arg) => arg.toJSON()),
    };
  }
}
export abstract class BinaryPattern extends BasePattern {
  /** @hidden */
  public left: Pattern;
  /** @hidden */
  public right: Pattern;
  constructor(left: Pattern, right: Pattern, loc?: SourceLocation) {
    super(loc);
    this.left = left;
    this.right = right;
  }
  protected abstract get jsonType(): BinaryPatternKind;
  public abstract toString(): string;
  public toJSON(): SerializeNode {
    return {
      type: this.jsonType,
      left: this.left.toJSON(),
      right: this.right.toJSON(),
    };
  }
}
