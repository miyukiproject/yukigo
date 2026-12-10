/**
 * The state lowering carries through a class: the class table, the class and
 * method being lowered, and the local variables in scope with their types.
 */
import type { TypeRef } from "../parser/syntax.js";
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
    const field = this.table.field(this.className, name);
    if (field !== undefined) {
      return { kind: "field", field };
    }
    return this.table.has(name) ? { kind: "class", name } : { kind: "unknown" };
  }

  public methods(name: string, arity: number): MethodInfo[] {
    return this.table.methods(this.className, name, arity);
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
    context.returnType = returnType;
    return context;
  }
}

/** The global a static field lives in: `Counter.count`, a name no Java program can spell. */
export const staticFieldName = (owner: string, field: string): string => `${owner}.${field}`;

/** The method that holds a class's constructor bodies, one per arity: `<init:Point>`. */
export const initSelector = (className: string): string => `<init:${className}>`;
