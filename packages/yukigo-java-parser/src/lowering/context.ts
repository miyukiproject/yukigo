/**
 * The state lowering carries through a class: the class table, the class and
 * method being lowered, and the local variables in scope with their types.
 */
import { type Expression, FieldAccess as YuFieldAccess, type Statement, SymbolPrimitive } from "yukigo-ast";
import type { TypeRef } from "../parser/syntax.js";
import { loc } from "./builders.js";
import type { ClassTable, FieldInfo, MethodInfo } from "./classTable.js";

/** A construct this package does not lower, with the reason. */
export class JavaUnsupported extends Error {
  constructor(feature: string, line?: number) {
    super(`Unsupported Java feature: ${feature}${line === undefined ? "" : ` (line ${line})`}`);
    this.name = "JavaUnsupported";
  }
}

export type NameResolution =
  | { kind: "local"; type: TypeRef }
  | { kind: "field"; field: FieldInfo }
  | { kind: "class"; name: string }
  | { kind: "unknown" };

export class LoweringContext {
  private readonly scopes: Array<Map<string, TypeRef>> = [];
  private counter = 0;
  /** The type `return` converts to in the method being lowered. */
  public returnType: TypeRef | undefined;
  /** Whether the code being lowered has no `this`: a static method or initializer. */
  public isStatic = false;
  /**
   * Where anonymous and local classes lifted out of this class's code go
   * (lifted.ts): they become its member classes. Unset outside a class.
   */
  public lifted: Statement[] | undefined;

  constructor(
    public readonly table: ClassTable,
    public readonly className: string,
  ) {}

  /** Runs `body` in a nested scope of local variables. */
  public scoped<R>(body: () => R): R {
    this.scopes.push(new Map());
    try {
      return body();
    } finally {
      this.scopes.pop();
    }
  }

  public declare(name: string, type: TypeRef): void {
    const scope = this.scopes.at(-1);
    if (scope === undefined) {
      this.scopes.push(new Map([[name, type]]));
      return;
    }
    scope.set(name, type);
  }

  /** The locals in scope, the innermost declaration of each name. */
  public locals(): Map<string, TypeRef> {
    return new Map(this.scopes.flatMap((scope) => [...scope]));
  }

  public local(name: string): TypeRef | undefined {
    for (let i = this.scopes.length - 1; i >= 0; i--) {
      const type = this.scopes[i].get(name);
      if (type !== undefined) {
        return type;
      }
    }
    return undefined;
  }

  /** What a bare name means here: a local, a field (of `this` or static), a class, or nothing known. */
  public resolve(name: string): NameResolution {
    const local = this.local(name);
    if (local !== undefined) {
      return { kind: "local", type: local };
    }
    // A field of the class, or of a class it is declared in (J9): the core
    // finds an enclosing instance's fields in scope.
    const field = this.table
      .enclosingChain(this.className)
      .map((owner) => this.table.field(owner, name))
      .find((f) => f !== undefined);
    if (field !== undefined) {
      return { kind: "field", field };
    }
    return this.table.has(name) ? { kind: "class", name } : { kind: "unknown" };
  }

  /** The methods a call with no receiver can mean: the class's, else those of the nearest class it is declared in. */
  public methods(name: string, arity: number): MethodInfo[] {
    return (
      this.table
        .enclosingChain(this.className)
        .map((owner) => this.table.methods(owner, name, arity))
        .find((methods) => methods.length > 0) ?? []
    );
  }

  /**
   * An expression for the class `name`: its plain name where it is in scope,
   * which for a member class is inside the class it is declared in; else
   * qualified by that class (`Outer.Inner`), as a field of it (core J9).
   */
  public classReference(name: string, line?: number): Expression {
    const enclosing = this.table.get(name)?.enclosing;
    if (enclosing === undefined || this.table.enclosingChain(this.className).includes(enclosing)) {
      return new SymbolPrimitive(name, loc(line));
    }
    return new YuFieldAccess(this.classReference(enclosing, line), new SymbolPrimitive(name, loc(line)), loc(line));
  }

  /** The qualifier `new` needs for the class `name` here: none where its plain name is in scope. */
  public newQualifier(name: string, line?: number): Expression | undefined {
    const enclosing = this.table.get(name)?.enclosing;
    return enclosing === undefined || this.table.enclosingChain(this.className).includes(enclosing)
      ? undefined
      : this.classReference(enclosing, line);
  }

  /** A name no Java program can spell, for temporaries. */
  public fresh(hint: string): string {
    this.counter += 1;
    return `#${hint}${this.counter}`;
  }

  /** A context for another method of the same class. */
  public forMember(isStatic: boolean, returnType?: TypeRef): LoweringContext {
    const context = new LoweringContext(this.table, this.className);
    context.isStatic = isStatic;
    context.lifted = this.lifted;
    context.returnType = returnType;
    return context;
  }
}

/** The method that holds a class's constructor bodies, one per arity: `<init:Point>`. */
export const initSelector = (className: string): string => `<init:${className}>`;
