import type { Visibility } from "yukigo-ast";
import { ExecutionCommand } from "../../components/kernel/commands.js";
import { InterpreterError } from "../../errors.js";
import { boolean, error, raise, type EnvStack } from "../../utils.js";
import { YuValue } from "../YuValue.js";
import { RuntimeFunction } from "./RuntimeFunction.js";
import { RuntimeObject } from "./RuntimeObject.js";

export class RuntimeClass extends YuValue {
  public readonly kind = "RuntimeClass";
  /** Names of the fields this class declares as constant. */
  public constantFields: ReadonlySet<string> = new Set();

  public withConstantFields(names: ReadonlySet<string>): this {
    this.constantFields = names;
    return this;
  }

  /** The fields it declares private or protected. */
  public fieldVisibility: ReadonlyMap<string, Visibility> = new Map();

  public withFieldVisibility(visibility: ReadonlyMap<string, Visibility>): this {
    this.fieldVisibility = visibility;
    return this;
  }

  /** Methods the class itself understands, keyed `selector/arity` like `methods`. */
  public classMethods: ReadonlyMap<string, RuntimeFunction> = new Map();

  /**
   * Where the class was declared, so its superclass and mixins are found by
   * name there, not wherever a message reaches it. Unset for a global class.
   */
  public scope?: EnvStack;

  public withScope(scope: EnvStack): this {
    this.scope = scope;
    return this;
  }

  public withClassMethods(methods: ReadonlyMap<string, RuntimeFunction>): this {
    this.classMethods = methods;
    return this;
  }

  constructor(
    public identifier: string,
    public fields: Map<string, YuValue>,
    public methods: Map<string, RuntimeFunction>,
    public mixins: string[],
    public superclass?: string,
    public fieldInitializers?: Map<string, any>,
    private isAbstract: boolean = false,
  ) {
    super();
  }

  public equals(other: YuValue): ExecutionCommand {
    return boolean(other === this);
  }
  public compare(other: YuValue): ExecutionCommand {
    return raise(error("RuntimeClass.compare", "Classes are not comparable"));
  }

  /** Names of the parents, in lookup order: mixins, then the superclass. */
  public getHierarchy(): string[] {
    return this.superclass === undefined
      ? [...this.mixins]
      : [...this.mixins, this.superclass];
  }
  /**
   * Creates a new instance of an Object.
   */
  public instantiate(identifier: string): RuntimeObject {
    if (this.isAbstract)
      throw new InterpreterError(
        "[ObjectRuntime]",
        `Cannot instantiate abstract class ${this.identifier}`,
      );
    const instance = new RuntimeObject(
      identifier,
      this.identifier,
      new Map(this.fields),
      new Map(),
    );
    instance.scope = this.scope;
    return instance;
  }

  public toJSON(): unknown {
    return {
      identifier: this.identifier,
      superclass: this.superclass,
      mixins: this.mixins,
      isAbstract: this.isAbstract,
    };
  }

  public toString(): string {
    return `[Class: ${this.identifier}]`;
  }
}

export function isRuntimeClass(val: YuValue): val is RuntimeClass {
  return val instanceof RuntimeClass;
}
