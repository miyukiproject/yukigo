import {
  AST,
  ASTNode,
  Attribute,
  Class,
  Fact,
  Function,
  Method,
  Rule,
  TraverseVisitor,
  Object,
  Variable,
  Sequence,
} from "yukigo-ast";
import { RuntimeContext } from "./RuntimeContext.js";
import { InterpreterError, UnexpectedNode } from "../errors.js";
import { YukigoKernel } from "./kernel/index.js";
import { EvalCommand } from "./kernel/commands.js";
import {
  RuntimeFunction,
  EquationRuntime,
  RuntimeClass,
  RuntimeObject,
  isRuntimePredicate,
  RuntimePredicate,
  YuValue,
} from "../primitives/index.js";
import { InterpreterVisitor } from "./evaluators/index.js";
import {
  evaluateStep,
  type InitializationStep,
  initializationSteps,
  namedArguments,
} from "./evaluators/objectInitialization.js";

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

class FunctionArityMismatch extends InterpreterError {
  constructor(identifier: string) {
    super(
      "[EnvBuilder]",
      `All equations of ${identifier} must have the same arity`,
    );
  }
}

/**
 * Builds the initial environment by collecting all top-level function declarations.
 * Each function captures a closure of the environment at its definition time,
 * allowing recursion by including itself in the closure.
 */
export class EnvBuilderVisitor extends TraverseVisitor {
  private deferredInitializations: DeferredInitialization[] = [];
  constructor(private ctx: RuntimeContext) {
    super();
  }
  public build(ast: AST): void {
    this.declareGlobalSymbols(ast);
    this.initializeGlobalStates();
  }

  private declareGlobalSymbols(ast: AST): void {
    for (const node of ast) node.accept(this);
  }

  private initializeGlobalStates(): void {
    for (const initialization of this.deferredInitializations) {
      initialization.execute(this.ctx);
    }
  }

  visitSequence(node: Sequence): void {
    for (const stmt of node.statements) stmt.accept(this);
  }
  visitFunction(node: Function): void {
    const name = node.identifier.value;

    if (this.ctx.config.debug)
      console.log(`[EnvBuilder] Defining function: ${name}`);

    if (node.equations.length === 0) throw new FunctionWithNoEquations(name);

    const arity = node.equations[0].patterns.length;

    if (node.equations.some((eq) => eq.patterns.length !== arity))
      throw new FunctionArityMismatch(name);

    let placeholder = new RuntimeFunction(0, []);
    this.ctx.defineGlobal(name, placeholder);

    const equations: EquationRuntime[] = node.equations.map((eq) => ({
      patterns: eq.patterns,
      body: eq.body,
    }));

    const runtimeFunc = new RuntimeFunction(
      arity,
      equations,
      name,
      undefined,
      this.ctx.env,
    );
    this.ctx.defineGlobal(name, runtimeFunc);
  }
  visitClass(node: Class): void {
    const identifier = node.identifier.value;

    if (this.ctx.config.debug)
      console.log(`[EnvBuilder] Defining class: ${identifier}`);

    const superclass = node.extendsSymbol?.value;
    const mixins = node.includes.map((symbol) => symbol.value);

    const collector = new OOPCollector(this.ctx);
    node.expression.accept(collector);

    const fields = collector.collectedFields;
    const methods = collector.collectedMethods;

    const runtimeClass = new RuntimeClass(
      identifier,
      fields,
      methods,
      mixins,
      superclass,
      collector.fieldInitializers,
    ).withConstantFields(collector.constantFields);

    this.ctx.defineGlobal(identifier, runtimeClass);
  }
  visitObject(node: Object): void {
    const identifier = node.identifier.value;

    if (this.ctx.config.debug)
      console.log(`[EnvBuilder] Defining object: ${identifier}`);

    const collector = new OOPCollector(this.ctx);
    node.expression.accept(collector);

    const fields = this.resolveObjectFields(node, collector);
    const methods = collector.collectedMethods;

    const runtimeObject = new RuntimeObject(
      identifier,
      (node as any).extendsSymbol?.value || "",
      fields,
      methods,
      "declared",
    ).withConstantFields(collector.constantFields);

    // Encolamos de forma declarativa la inicialización tardía delegando la tarea
    const steps = initializationSteps(
      this.collectAllInitializers(node, collector),
      namedArguments((node as any).extendsArgs ?? []),
    );
    this.deferredInitializations.push(
      new DeferredInitialization(runtimeObject, steps),
    );

    this.ctx.defineGlobal(identifier, runtimeObject);
  }

  private resolveObjectFields(
    node: Object,
    collector: OOPCollector,
  ): Map<string, YuValue> {
    const fields = collector.collectedFields;
    const extendsSymbol = (node as any).extendsSymbol?.value;

    if (extendsSymbol) {
      const classDef = this.ctx.lookup(extendsSymbol);
      if (classDef && classDef instanceof RuntimeClass) {
        const inheritedFields = this.getClassFields(classDef);
        for (const [k, v] of inheritedFields.entries()) {
          if (!fields.has(k)) fields.set(k, v);
        }
      }
    }
    return fields;
  }

  private collectAllInitializers(
    node: Object,
    collector: OOPCollector,
  ): Map<string, ASTNode> {
    const initializers = new Map<string, ASTNode>();
    const extendsSymbol = (node as any).extendsSymbol?.value;

    // 1. Heredados de la Clase Madre
    if (extendsSymbol) {
      const classDef = this.ctx.lookup(extendsSymbol);
      if (classDef && classDef instanceof RuntimeClass) {
        for (const [k, expr] of this.getClassInitializers(classDef).entries()) {
          initializers.set(k, expr);
        }
      }
    }

    // 2. Definiciones locales del propio Objeto
    for (const [k, expr] of collector.fieldInitializers.entries()) {
      initializers.set(k, expr);
    }

    return initializers;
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
  private getClassFields(classDef: RuntimeClass): Map<string, YuValue> {
    const fields = new Map<string, YuValue>();
    const collect = (c: RuntimeClass) => {
      if (c.superclass) {
        const superDef = this.ctx.lookup(c.superclass);
        if (superDef && superDef instanceof RuntimeClass) {
          collect(superDef);
        }
      }
      for (const mixin of c.mixins) {
        const mixinDef = this.ctx.lookup(mixin);
        if (mixinDef && mixinDef instanceof RuntimeClass) {
          collect(mixinDef);
        }
      }
      for (const [k, v] of c.fields.entries()) {
        fields.set(k, v);
      }
    };
    collect(classDef);
    return fields;
  }

  private getClassInitializers(classDef: RuntimeClass): Map<string, any> {
    const initializers = new Map<string, any>();
    const collect = (c: RuntimeClass) => {
      if (c.superclass) {
        const superDef = this.ctx.lookup(c.superclass);
        if (superDef && superDef instanceof RuntimeClass) {
          collect(superDef);
        }
      }
      for (const mixin of c.mixins) {
        const mixinDef = this.ctx.lookup(mixin);
        if (mixinDef && mixinDef instanceof RuntimeClass) {
          collect(mixinDef);
        }
      }
      const cInitializers = c.fieldInitializers;
      if (cInitializers) {
        for (const [k, v] of cInitializers.entries()) {
          initializers.set(k, v);
        }
      }
    };
    collect(classDef);
    return initializers;
  }

  visitVariable(node: Variable): void {
    const identifier = node.identifier.value;

    if (this.ctx.config.debug)
      console.log(`[EnvBuilder] Defining variable: ${identifier}`);

    // Defined in the current frame: global when building the program, local
    // when hoisting the declarations of a method body or a let expression.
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
 * Initializes a named object once every global is defined. Unlike `new`, a
 * failing step does not abort the rest: the field keeps its placeholder and
 * the other fields are still initialized.
 */
class DeferredInitialization {
  constructor(
    private runtimeObject: RuntimeObject,
    private steps: InitializationStep[],
  ) {}

  public execute(ctx: RuntimeContext): void {
    for (const step of this.steps) {
      this.runStep(step, ctx);
    }
  }

  private runStep(step: InitializationStep, ctx: RuntimeContext): void {
    // The whole environment is restored afterwards: if the step fails inside
    // a method call, the frames pushed by that call are never popped.
    const savedEnv = ctx.env;
    try {
      const visitor = new InterpreterVisitor(ctx);
      const kernel = new YukigoKernel(visitor, "first");
      const value = kernel.run(
        evaluateStep(visitor, ctx, this.runtimeObject, step),
      );
      this.runtimeObject.setField(step.field, value);
    } catch (error) {
      this.logWarning(step.field, error, ctx);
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
  public collectedFields: Map<string, YuValue> = new Map();
  public fieldInitializers: Map<string, ASTNode> = new Map();
  public constantFields = new Set<string>();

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
    this.collectedMethods.set(key, runtimeMethod);
  }

  visitAttribute(node: Attribute) {
    const fieldName = node.identifier.value;
    // Registramos la expresión diferida
    this.fieldInitializers.set(fieldName, node.expression);
    if (node.constant) {
      this.constantFields.add(fieldName);
    }

    // Inicializamos transitoriamente el campo con YuNil para reservar su espacio en la firma
    const initialPlaceholder = (global as any).YuNil?.getInstance() || null;
    this.collectedFields.set(fieldName, initialPlaceholder);
  }

  public fallback(node: ASTNode): string {
    throw new UnexpectedNode(node.constructor.name, "OOPCollector");
  }
}
