import type { Visibility } from "yukigo-ast";
import type { ExecutionCommand } from "../../components/kernel/commands.js";
import { InterpreterError } from "../../errors.js";
import { boolean, error, raise, type EnvStack } from "../../utils.js";
import { YuValue } from "../YuValue.js";
import type { RuntimeClass } from "./RuntimeClass.js";
import type { RuntimeFunction } from "./RuntimeFunction.js";

export type OOPEntity = RuntimeClass | RuntimeObject;

export type OOPMatch = {
  method: RuntimeFunction;
  holder: OOPEntity;
};

/**
 * How an object came to exist: declared by name in the program
 * (`object pepita {}`), written as a literal inside an expression (an
 * anonymous object), or created from a class (`new Ave()`).
 */
export type RuntimeObjectOrigin = "declared" | "literal" | "instance";

export class RuntimeObject extends YuValue {
  public readonly kind = "RuntimeObject";
  /** Names of the fields this object declares as constant. */
  public constantFields: ReadonlySet<string> = new Set();
  /** Mixins of the object, in lookup order. */
  public mixins: readonly string[] = [];
  /** For an instance of an inner class, the instance of the enclosing class it belongs to. */
  public outer?: RuntimeObject;

  public withConstantFields(names: ReadonlySet<string>): this {
    this.constantFields = names;
    return this;
  }

  /** The fields it declares private or protected. */
  public fieldVisibility: ReadonlyMap<string, Visibility> = new Map();

  public withFieldVisibility(
    visibility: ReadonlyMap<string, Visibility>,
  ): this {
    this.fieldVisibility = visibility;
    return this;
  }

  public withMixins(names: readonly string[]): this {
    this.mixins = names;
    return this;
  }

  /** Names of the parents, in lookup order: mixins, then the class. */
  /** Where its class and mixins are found by name. Unset when they are global. */
  public scope?: EnvStack;

  public getHierarchy(): string[] {
    return this.className === ""
      ? [...this.mixins]
      : [...this.mixins, this.className];
  }

  constructor(
    public identifier: string,
    public className: string,
    public fields: Map<string, YuValue>,
    public methods: Map<string, RuntimeFunction>,
    public readonly origin: RuntimeObjectOrigin = "instance",
  ) {
    super();
  }

  public equals(other: YuValue): ExecutionCommand {
    return boolean(other === this);
  }
  public compare(other: YuValue): ExecutionCommand {
    return raise(error("RuntimeClass.compare", "Objects are not comparable"));
  }

  public hasField(name: string): boolean {
    return this.fields.has(name);
  }

  public getField(name: string): YuValue {
    if (!this.hasField(name))
      throw new InterpreterError(
        "[ObjectRuntime]",
        `Field '${name}' not found in ${this.className}`,
      );
    return this.fields.get(name)!;
  }

  public setField(name: string, value: YuValue): void {
    if (!this.hasField(name))
      throw new InterpreterError(
        "[ObjectRuntime]",
        `Cannot set unknown field '${name}'`,
      );
    this.fields.set(name, value);
  }

  public getMethod(name: string): RuntimeFunction {
    if (!this.hasMethod(name))
      throw new InterpreterError(
        "[ObjectRuntime]",
        `${this.className} does not understand '${name}`,
      );
    return this.methods.get(name)!;
  }
  public hasMethod(name: string): boolean {
    return this.methods.has(name);
  }
  /**
   * Scope for evaluating field initializers: "self" plus the fields set so far,
   * so an initializer can read sibling fields
   */
  public createInitializerScope(): Map<string, YuValue> {
    const scope = new Map<string, YuValue>();
    scope.set("self", this);
    for (const [key, val] of this.fields) {
      scope.set(key, val);
    }
    return scope;
  }

  /**
   * Scope a method runs in, innermost first: the object's own fields (the
   * live map, so reads see current values and assignments write to the
   * object), then `self` and the method's context, then `outer`, the
   * environment where the method was defined. With `fieldsInScope` false
   * (a language without implicit `self`), the fields are left out: they are
   * reached only through `self`.
   */
  public createDispatchScope(
    match: OOPMatch,
    targetName: YuValue,
    outer: EnvStack,
    constants: ReadonlySet<string>,
    fieldsInScope = true,
  ): EnvStack {
    const context = new Map<string, YuValue>([
      ["self", this],
      ["__CONTEXT_CLASS__", match.holder],
      ["__METHOD_NAME__", targetName],
    ]);
    if (!fieldsInScope) return { head: context, tail: outer };
    return {
      head: this.fields,
      constants,
      tail: { head: context, tail: outer },
    };
  }

  public toJSON(keyOrSeen?: string | Set<YuValue>): unknown {
    const seen = keyOrSeen instanceof Set ? keyOrSeen : new Set<YuValue>();
    if (seen.has(this)) return { identifier: this.identifier, circular: true };
    seen.add(this);

    const fieldsJSON: Record<string, unknown> = {};
    for (const [key, val] of this.fields) fieldsJSON[key] = val.toJSON(seen);

    seen.delete(this);
    return {
      identifier: this.identifier,
      className: this.className,
      fields: fieldsJSON,
    };
  }

  public toString(seen = new Set<YuValue>()): string {
    if (seen.has(this))
      return this.identifier || this.className || "object (circular)";
    seen.add(this);

    const fieldsArray: string[] = [];
    for (const [k, v] of this.fields.entries()) {
      fieldsArray.push(`${k}=${v ? v.toString(seen) : "nil"}`);
    }
    const name = this.identifier || this.className || "object";
    seen.delete(this);
    return `${name}[${fieldsArray.join(", ")}]`;
  }
}

export function isRuntimeObject(val: YuValue): val is RuntimeObject {
  return val instanceof RuntimeObject;
}
