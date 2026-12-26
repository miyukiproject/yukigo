import type { ASTNode, Class, Interface, Visibility } from "yukigo-ast";
import type { ExecutionCommand } from "../../components/kernel/commands.js";
import { InterpreterError } from "../../errors.js";
import { boolean, error, raise, type EnvStack } from "../../utils.js";
import { YuValue } from "../YuValue.js";
import type{ RuntimeFunction } from "./RuntimeFunction.js";
import { RuntimeObject } from "./RuntimeObject.js";
import { YuNil } from "../scalars/YuNil.js";

/** What a class declares for its own fields: see `RuntimeClass.withClassState`. */
export interface ClassState {
  initializers: ReadonlyMap<string, ASTNode>;
  constants: ReadonlySet<string>;
  visibility: ReadonlyMap<string, Visibility>;
}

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

  /**
   * Its member classes' frame on top of `scope`, where its methods run:
   * class-side initializers see the member classes there too. Unset when it
   * has no member classes.
   */
  public memberScope?: EnvStack;

  public withScope(scope: EnvStack): this {
    this.scope = scope;
    return this;
  }

  public withClassMethods(methods: ReadonlyMap<string, RuntimeFunction>): this {
    this.classMethods = methods;
    return this;
  }

  /** The fields of the class itself (static fields), live: methods read and assign this map. */
  public classFields = new Map<string, YuValue>();
  /** The expression each class field is initialized with, in declaration order. */
  public classFieldInitializers: ReadonlyMap<string, ASTNode> = new Map();
  /** The class fields it declares constant. */
  public classConstantFields: ReadonlySet<string> = new Set();
  /** The class fields it declares private or protected. */
  public classFieldVisibility: ReadonlyMap<string, Visibility> = new Map();

  /** The classes declared among its members, by name (J9). */
  public memberClasses = new Map<string, RuntimeClass>();
  /** For a member class, the class it is declared in. */
  public enclosing?: RuntimeClass;
  /** For a member class, whether each instance belongs to an instance of `enclosing` (Java's inner classes). */
  public inner = false;

  /** The member class declarations, which `buildClass` turns into `memberClasses`. */
  public memberNodes: ReadonlyArray<Class | Interface> = [];

  public withMemberNodes(nodes: ReadonlyArray<Class | Interface>): this {
    this.memberNodes = nodes;
    return this;
  }

  /** Whether it is an interface: an entity classes include, which is never instantiated. */
  public isInterface = false;

  public asInterface(): this {
    this.isInterface = true;
    return this;
  }

  public withClassState(state: ClassState): this {
    this.classFields = new Map([...state.initializers.keys()].map((name) => [name, YuNil.getInstance()]));
    this.classFieldInitializers = state.initializers;
    this.classConstantFields = state.constants;
    this.classFieldVisibility = state.visibility;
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
  public compare(_: YuValue): ExecutionCommand {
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
    if (this.isInterface || this.isAbstract) {
      throw new InterpreterError(
        "[ObjectRuntime]",
        `Cannot instantiate ${this.isInterface ? "interface" : "abstract class"} ${this.identifier}`,
      );
    }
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
