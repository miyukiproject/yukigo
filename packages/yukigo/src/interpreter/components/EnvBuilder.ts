import {
  type AST,
  type ASTNode,
  type Attribute,
  Class,
  type EntryPoint,
  type Fact,
  Function,
  type Import,
  Interface,
  type Method,
  type ObjectConstructor,
  type Rule,
  TraverseVisitor,
  type Object,
  type Record as RecordNode,
  type Variable,
  Sequence,
  type Visibility,
} from "yukigo-ast";
import type { RuntimeContext } from "./RuntimeContext.js";
import { constructorKey, methodKey } from "./runtimes/constructorKey.js";
import { InterpreterError, UnexpectedNode } from "../errors.js";
import { YukigoKernel } from "./kernel/index.js";
import {
  BindCommand,
  EvalCommand,
  type ExecutionCommand,
  StepCommand,
} from "./kernel/commands.js";
import {
  RuntimeFunction,
  type EquationRuntime,
  RuntimeClass,
  RuntimeObject,
  isRuntimePredicate,
  RuntimePredicate,
  type YuValue,
} from "../primitives/index.js";
import { InterpreterVisitor } from "./evaluators/index.js";
import {
  evaluateStep,
  type InitializationStep,
  initializationSteps,
  namedArguments,
} from "./evaluators/objectInitialization.js";
import { inheritedFrom, objectParents } from "./evaluators/utils.js";
import { defineRecord } from "./dataTypes.js";
import { initializeClassFields } from "./classState.js";

class NotValidPredicate extends InterpreterError {
  constructor(identifier: string) {
    super(
      "[EnvBuilder]",
      `"${identifier}" is not a predicate. Maybe there is something else defined as "${identifier}"?`,
    );
  }
}

class FunctionWithNoEquations extends InterpreterError {
  constructor(identifier: string) {
    super("[EnvBuilder]", `Function ${identifier} has no equations`);
  }
}

/**
 * The runtime class of a `Class` node. Its methods close over the current
 * environment, where it is being declared.
 */
export const buildClass = (node: Class, ctx: RuntimeContext): RuntimeClass =>
  withMemberFrame(node, ctx, (frame) => {
    const runtimeClass = buildClassBody(node, ctx);
    runtimeClass.inner = node.inner;
    defineMembers(runtimeClass, frame, ctx);
    return runtimeClass;
  });

/** The classes and interfaces declared directly among `node`'s members. */
const memberNodes = (node: Class | Interface): Array<Class | Interface> =>
  node.expression instanceof Sequence
    ? node.expression.statements.filter((stmt): stmt is Class | Interface => stmt instanceof Class || stmt instanceof Interface)
    : [];

/**
 * Builds a class or interface with its member classes in a frame of their
 * own between it and the environment where it is declared: its methods, and
 * its member classes', close over that frame, so they reach the member
 * classes by their plain names.
 */
const withMemberFrame = (
  node: Class | Interface,
  ctx: RuntimeContext,
  build: (frame: Map<string, YuValue> | undefined) => RuntimeClass,
): RuntimeClass => {
  if (memberNodes(node).length === 0) {
    return build(undefined);
  }
  const saved = ctx.env;
  const frame = new Map<string, YuValue>();
  ctx.setEnv({ head: frame, tail: saved });
  try {
    const built = build(frame);
    built.memberScope = ctx.env;
    return built;
  } finally {
    ctx.setEnv(saved);
  }
};

/** Builds the member classes the collector found and defines them in `frame` and on `owner`. */
const defineMembers = (owner: RuntimeClass, frame: Map<string, YuValue> | undefined, ctx: RuntimeContext): void => {
  if (frame === undefined) return;
  for (const member of owner.memberNodes) {
    const built = member instanceof Interface ? buildInterface(member, ctx) : buildClass(member, ctx);
    built.enclosing = owner;
    built.withScope(ctx.env);
    frame.set(member.identifier.value, built);
    owner.memberClasses.set(member.identifier.value, built);
  }
};

/** A class and its member classes, all the way down. */
export const withMemberClasses = (cls: RuntimeClass): RuntimeClass[] => [
  cls,
  ...[...cls.memberClasses.values()].flatMap(withMemberClasses),
];

const buildClassBody = (node: Class, ctx: RuntimeContext): RuntimeClass => {
  const collector = new OOPCollector(ctx);
  node.expression.accept(collector);
  return new RuntimeClass(
    node.identifier.value,
    collector.collectedFields,
    collector.collectedMethods,
    node.includes.map((symbol) => symbol.value),
    node.extendsSymbol?.value,
    collector.fieldInitializers,
  )
    .withConstantFields(collector.constantFields)
    .withFieldVisibility(collector.fieldVisibility)
    .withClassMethods(collector.collectedClassMethods)
    .withClassState(collector.classState)
    .withMemberNodes(collector.memberNodes);
};

/**
 * The runtime entity of an `Interface` node: what a class includes, with the
 * interfaces it extends as its mixins. Its abstract methods are left out, so
 * they never hide an inherited implementation.
 */
export const buildInterface = (node: Interface, ctx: RuntimeContext): RuntimeClass =>
  withMemberFrame(node, ctx, (frame) => {
    const runtimeInterface = buildInterfaceBody(node, ctx);
    defineMembers(runtimeInterface, frame, ctx);
    return runtimeInterface;
  });

const buildInterfaceBody = (node: Interface, ctx: RuntimeContext): RuntimeClass => {
  const collector = new OOPCollector(ctx, true);
  node.expression.accept(collector);
  return new RuntimeClass(
    node.identifier.value,
    collector.collectedFields,
    collector.collectedMethods,
    node.extendsSymbol.map((symbol) => symbol.value),
    undefined,
    collector.fieldInitializers,
  )
    .asInterface()
    .withClassMethods(collector.collectedClassMethods)
    .withClassState(collector.classState)
    .withMemberNodes(collector.memberNodes);
};

/** The names an `Import` takes: the listed ones, which its module must export, or all. */
const importedNames = (
  node: Import,
  modules: ReadonlyMap<string, readonly string[]> | undefined,
): readonly string[] => {
  const module = node.module.value;
  const exported = modules === undefined ? undefined : modules.get(module);
  if (exported === undefined) {
    throw new InterpreterError("Import", `Unknown module: ${module}`);
  }
  const names = node.names === undefined ? exported : node.names.map((name) => name.value);
  const missing = names.find((name) => !exported.includes(name));
  if (missing !== undefined) {
    throw new InterpreterError("Import", `Module ${module} does not export '${missing}'`);
  }
  return names;
};

/**
 * Builds the initial environment by collecting all top-level function declarations.
 * Each function captures a closure of the environment at its definition time,
 * allowing recursion by including itself in the closure.
 */
export class EnvBuilderVisitor extends TraverseVisitor {
  private readonly deferredInitializations: Array<DeferredInitialization | DeferredClassInitialization> = [];
  private readonly imports: Import[] = [];
  constructor(private readonly ctx: RuntimeContext) {
    super();
  }
  public build(ast: AST): void {
    this.declareGlobalSymbols(ast);
    for (const node of this.imports) {
      this.resolveImport(node);
    }
    this.initializeGlobalStates();
  }

  /**
   * Defines, in the current frame, the functions declared directly in a body.
   * Nothing else is hoisted: the other statements run in order.
   */
  public hoistFunctions(statements: readonly ASTNode[]): void {
    for (const stmt of statements) {
      if (stmt instanceof Function) {
        this.visitFunction(stmt);
      }
    }
  }

  private declareGlobalSymbols(ast: AST): void {
    for (const node of ast) {
      node.accept(this);
    }
  }

  private initializeGlobalStates(): void {
    for (const initialization of this.deferredInitializations) {
      initialization.execute(this.ctx);
    }
  }

  visitSequence(node: Sequence): void {
    for (const stmt of node.statements) {
      stmt.accept(this);
    }
  }

  /** Resolved once every declaration is defined, so its order does not matter. */
  visitImport(node: Import): void {
    this.imports.push(node);
  }

  /**
   * Binds the names the module exports as `prefix.name`, where the prefix is
   * the alias or the module. Unqualified names need no binding: the prelude
   * is reachable without imports.
   */
  private resolveImport(node: Import): void {
    const prefix = node.alias?.value ?? node.module.value;
    for (const name of importedNames(node, this.ctx.config.modules)) {
      if (!this.ctx.isDefined(name)) {
        throw new InterpreterError(
          "Import",
          `Module ${node.module.value} exports '${name}', but the prelude does not define it`,
        );
      }
      this.ctx.define(`${prefix}.${name}`, this.ctx.lookup(name));
    }
  }

  /** Recorded for `Interpreter.run`, not run: a program has at most one. */
  visitEntryPoint(node: EntryPoint): void {
    const previous = this.ctx.entryPoint;
    if (previous !== undefined) {
      throw new InterpreterError(
        "EnvBuilder",
        `A program has one entry point, but it declares '${previous.identifier.value}' and '${node.identifier.value}'`,
      );
    }
    this.ctx.entryPoint = node;
  }
  visitFunction(node: Function): void {
    const name = node.identifier.value;

    if (this.ctx.config.debug) {
      console.log(`[EnvBuilder] Defining function: ${name}`);
    }

    if (node.equations.length === 0) {
      throw new FunctionWithNoEquations(name);
    }

    const arity = node.equations[0].patterns.length;

    const equations: EquationRuntime[] = node.equations.map((eq) => ({
      patterns: eq.patterns,
      body: eq.body,
      returnExpr: eq.returnExpr,
    }));

    const runtimeFunc = new RuntimeFunction(
      arity,
      equations,
      name,
      undefined,
      this.ctx.env,
    );
    // The current frame: global when building the program, the body's own
    // when hoisting a body, so a local function sees its parameters and ends
    // with the call.
    this.ctx.define(name, runtimeFunc);
  }
  /** Its constructors and field selectors */
  visitRecord(node: RecordNode): void {
    defineRecord(node, this.ctx);
  }
  visitClass(node: Class): void {
    const identifier = node.identifier.value;

    if (this.ctx.config.debug) {
      console.log(`[EnvBuilder] Defining class: ${identifier}`);
    }
    const runtimeClass = buildClass(node, this.ctx);
    this.ctx.defineGlobal(identifier, runtimeClass);
    for (const cls of withMemberClasses(runtimeClass)) {
      this.deferredInitializations.push(new DeferredClassInitialization(cls));
    }
  }
  visitInterface(node: Interface): void {
    const runtimeInterface = buildInterface(node, this.ctx);
    this.ctx.defineGlobal(node.identifier.value, runtimeInterface);
    for (const cls of withMemberClasses(runtimeInterface)) {
      this.deferredInitializations.push(new DeferredClassInitialization(cls));
    }
  }
  visitObject(node: Object): void {
    const identifier = node.identifier.value;

    if (this.ctx.config.debug) {
      console.log(`[EnvBuilder] Defining object: ${identifier}`);
    }
    const collector = new OOPCollector(this.ctx);
    node.expression.accept(collector);
    collector.rejectClassMethods(identifier);

    const inherited = inheritedFrom(objectParents(node), this.ctx);
    const fields = new Map([...inherited.fields, ...collector.collectedFields]);
    const runtimeObject = new RuntimeObject(
      identifier,
      node.extendsSymbol?.value ?? "",
      fields,
      collector.collectedMethods,
      "declared",
    )
      .withConstantFields(collector.constantFields)
      .withFieldVisibility(collector.fieldVisibility)
      .withMixins(node.includes.map((mixin) => mixin.value));

    // Inherited initializers first, then the object's own ones.
    const initializers = new Map([
      ...inherited.initializers,
      ...collector.fieldInitializers,
    ]);
    const steps = initializationSteps(
      initializers,
      namedArguments(node.extendsArgs ?? []),
    );
    this.deferredInitializations.push(
      new DeferredInitialization(runtimeObject, steps),
    );

    this.ctx.defineGlobal(identifier, runtimeObject);
  }

  visitFact(node: Fact): void {
    const identifier = node.identifier.value;

    if (this.ctx.config.debug)
      console.log(`[EnvBuilder] Defining fact: ${identifier}`);

    if (this.ctx.isDefined(identifier)) {
      const runtimeValue = this.ctx.lookup(identifier);
      if (!isRuntimePredicate(runtimeValue))
        throw new NotValidPredicate(identifier);
      runtimeValue.addClause(node);
    } else {
      const predicate = new RuntimePredicate(identifier, [node]);
      this.ctx.defineGlobal(identifier, predicate);
    }
  }

  visitRule(node: Rule): void {
    const identifier = node.identifier.value;

    if (this.ctx.config.debug)
      console.log(`[EnvBuilder] Defining rule: ${identifier}`);

    if (this.ctx.isDefined(identifier)) {
      const runtimeValue = this.ctx.lookup(identifier);
      if (!isRuntimePredicate(runtimeValue))
        throw new NotValidPredicate(identifier);
      runtimeValue.addClause(node);
    } else {
      const predicate = new RuntimePredicate(identifier, [node]);
      this.ctx.defineGlobal(identifier, predicate);
    }
  }

  visitVariable(node: Variable): void {
    const identifier = node.identifier.value;

    if (this.ctx.config.debug) {
      console.log(`[EnvBuilder] Defining variable: ${identifier}`);
    }

    const visitor = new InterpreterVisitor(this.ctx);
    const kernel = new YukigoKernel(visitor);
    this.ctx.define(identifier, kernel.run(new EvalCommand(node.expression)));
  }
  visit(node: ASTNode): void {
    return node.accept(this);
  }
  public fallback(node: ASTNode): string {
    throw new UnexpectedNode(node.constructor.name, "EnvBuilderVisitor");
  }
}

/** Initializes a class's own fields once every global is defined. */
class DeferredClassInitialization {
  constructor(private readonly runtimeClass: RuntimeClass) {}

  public execute(ctx: RuntimeContext): void {
    const savedEnv = ctx.env;
    try {
      const visitor = new InterpreterVisitor(ctx);
      new YukigoKernel(visitor, "first").run(initializeClassFields(visitor, ctx, this.runtimeClass));
    } finally {
      ctx.setEnv(savedEnv);
    }
  }
}

/**
 * Initializes a named object once every global is defined, then runs its
 * constructor with no arguments. Unlike `new`, a failing step does not abort
 * the rest: the field keeps its placeholder, the other fields are still
 * initialized, and the constructor still runs.
 */
class DeferredInitialization {
  constructor(
    private runtimeObject: RuntimeObject,
    private steps: InitializationStep[],
  ) {}

  public execute(ctx: RuntimeContext): void {
    for (const step of this.steps) {
      this.run(ctx, step.field, (visitor) =>
        new BindCommand(evaluateStep(visitor, ctx, this.runtimeObject, step), (value) => {
          this.runtimeObject.setField(step.field, value);
          return new StepCommand(value);
        }),
      );
    }
    this.run(ctx, "<constructor>", () => ctx.objRuntime.runConstructor(this.runtimeObject, []));
  }

  /** Runs one part of the initialization; a failure is only logged. */
  private run(
    ctx: RuntimeContext,
    part: string,
    command: (visitor: InterpreterVisitor) => ExecutionCommand,
  ): void {
    // The whole environment is restored afterwards: if the part fails inside
    // a method call, the frames pushed by that call are never popped.
    const savedEnv = ctx.env;
    try {
      const visitor = new InterpreterVisitor(ctx);
      new YukigoKernel(visitor, "first").run(command(visitor));
    } catch (error) {
      this.logWarning(part, error, ctx);
    } finally {
      ctx.setEnv(savedEnv);
    }
  }

  private logWarning(fieldName: string, error: any, ctx: RuntimeContext): void {
    if (ctx.config.debug) {
      console.log(
        `[EnvBuilder] [Warning Tardío] No se pudo evaluar el atributo ${fieldName} en '${this.runtimeObject.identifier}':`,
        error,
      );
    }
  }
}

export class OOPCollector extends TraverseVisitor {
  public collectedMethods: Map<string, RuntimeFunction> = new Map();
  /** Methods marked `isStatic`, which belong to the class itself. */
  public collectedClassMethods: Map<string, RuntimeFunction> = new Map();
  public collectedFields: Map<string, YuValue> = new Map();
  public fieldInitializers: Map<string, ASTNode> = new Map();
  public constantFields = new Set<string>();
  public fieldVisibility = new Map<string, Visibility>();
  /** The classes and interfaces declared among the members; built by `buildClass`. */
  public memberNodes: Array<Class | Interface> = [];
  /** The fields marked `isStatic`, which belong to the class itself. */
  public classState = {
    initializers: new Map<string, ASTNode>(),
    constants: new Set<string>(),
    visibility: new Map<string, Visibility>(),
  };

  /** With `skipAbstract`, abstract methods are not collected (an interface's). */
  constructor(
    private ctx: RuntimeContext,
    private readonly skipAbstract = false,
  ) {
    super();
  }

  visitMethod(node: Method) {
    if (this.skipAbstract && node.isAbstract) {
      return;
    }
    const name = node.identifier.value;
    const arity = node.equations[0].patterns.length;
    const key = methodKey(name, arity, node.signature);
    // Methods close over the environment where their object or class is
    // defined; dispatch adds the receiver's scope on top of it.
    const runtimeMethod = new RuntimeFunction(
      arity,
      [...node.equations],
      name,
      undefined,
      this.ctx.env,
    );
    runtimeMethod.visibility = node.visibility;
    (node.isStatic ? this.collectedClassMethods : this.collectedMethods).set(key, runtimeMethod);
  }

  /** Only a class has a class side: an object that declares class-side methods or fields is an error. */
  public rejectClassMethods(objectName: string): void {
    if (this.collectedClassMethods.size > 0) {
      throw new InterpreterError(
        "EnvBuilder",
        `Object '${objectName}' cannot declare class-side methods: ${[...this.collectedClassMethods.keys()].join(", ")}`,
      );
    }
    if (this.classState.initializers.size > 0) {
      throw new InterpreterError(
        "EnvBuilder",
        `Object '${objectName}' cannot declare class-side fields: ${[...this.classState.initializers.keys()].join(", ")}`,
      );
    }
  }

  visitObjectConstructor(node: ObjectConstructor) {
    const arity = node.equations[0].patterns.length;
    // Kept among the methods under a key no message can spell; see
    // `ObjectRuntime.runConstructor`.
    this.collectedMethods.set(
      constructorKey(arity, node.signature),
      new RuntimeFunction(
        arity,
        [...node.equations],
        node.identifier?.value ?? "constructor",
        undefined,
        this.ctx.env,
      ),
    );
  }

  visitClass(node: Class): void {
    this.memberNodes.push(node);
  }

  visitInterface(node: Interface): void {
    this.memberNodes.push(node);
  }

  /** A field of the class itself (`isStatic`). */
  private collectClassField(node: Attribute): void {
    const fieldName = node.identifier.value;
    this.classState.initializers.set(fieldName, node.expression);
    if (node.constant) {
      this.classState.constants.add(fieldName);
    }
    if (node.visibility !== undefined) {
      this.classState.visibility.set(fieldName, node.visibility);
    }
  }

  visitAttribute(node: Attribute): void {
    const fieldName = node.identifier.value;
    if (node.isStatic) {
      this.collectClassField(node);
      return;
    }
    this.collectInstanceField(node, fieldName);
  }

  /** A field of each instance, initialized when the instance is created. */
  private collectInstanceField(node: Attribute, fieldName: string): void {
    // Registramos la expresión diferida
    this.fieldInitializers.set(fieldName, node.expression);
    if (node.constant) {
      this.constantFields.add(fieldName);
    }
    if (node.visibility !== undefined) {
      this.fieldVisibility.set(fieldName, node.visibility);
    }

    // Inicializamos transitoriamente el campo con YuNil para reservar su espacio en la firma
    const initialPlaceholder = (global as any).YuNil?.getInstance() || null;
    this.collectedFields.set(fieldName, initialPlaceholder);
  }

  public fallback(node: ASTNode): string {
    throw new UnexpectedNode(node.constructor.name, "OOPCollector");
  }
}
