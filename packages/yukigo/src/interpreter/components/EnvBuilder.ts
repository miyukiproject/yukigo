import {
  type AST,
  type ASTNode,
  type Attribute,
  type Class,
  type EntryPoint,
  type Fact,
  Function,
  type Import,
  type Method,
  type ObjectConstructor,
  type Rule,
  TraverseVisitor,
  type Object,
  type Record as RecordNode,
  type Variable,
  type Sequence,
  type Visibility,
} from "yukigo-ast";
import type { RuntimeContext } from "./RuntimeContext.js";
import { constructorKey } from "./runtimes/constructorKey.js";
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
export const buildClass = (node: Class, ctx: RuntimeContext): RuntimeClass => {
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
    .withClassMethods(collector.collectedClassMethods);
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
  private readonly deferredInitializations: DeferredInitialization[] = [];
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
    this.ctx.defineGlobal(identifier, buildClass(node, this.ctx));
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

    if (this.ctx.config.debug)
      console.log(`[EnvBuilder] Defining variable: ${identifier}`);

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

  constructor(private ctx: RuntimeContext) {
    super();
  }

  visitMethod(node: Method) {
    const name = node.identifier.value;
    const arity = node.equations[0].patterns.length;
    const key = `${name}/${arity}`;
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

  /** Only a class has a class side: an object that declares class-side methods is an error. */
  public rejectClassMethods(objectName: string): void {
    if (this.collectedClassMethods.size > 0) {
      throw new InterpreterError(
        "EnvBuilder",
        `Object '${objectName}' cannot declare class-side methods: ${[...this.collectedClassMethods.keys()].join(", ")}`,
      );
    }
  }

  visitObjectConstructor(node: ObjectConstructor) {
    const arity = node.equations[0].patterns.length;
    // Kept among the methods under a key no message can spell; see
    // `ObjectRuntime.runConstructor`.
    this.collectedMethods.set(
      constructorKey(arity),
      new RuntimeFunction(
        arity,
        [...node.equations],
        node.identifier?.value ?? "constructor",
        undefined,
        this.ctx.env,
      ),
    );
  }

  visitAttribute(node: Attribute) {
    const fieldName = node.identifier.value;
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
