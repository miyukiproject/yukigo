import { methodForKey } from "./arity.js";
import { InterpreterError } from "../../errors.js";
import {
  YuValue,
  RuntimeClass,
  RuntimeObject,
  RuntimeFunction,
  isRuntimeObject,
  YuString,
  isRuntimeClass,
  YuBoolean,
  YuNil,
} from "../../primitives/index.js";
import { error, raise, type EnvStack } from "../../utils.js";
import { RuntimeContext } from "../RuntimeContext.js";
import { CONSTRUCTOR, constructorKey } from "./constructorKey.js";
import {
  defaultMethodResolvers,
  type DispatchRequest,
  type MethodResolver,
  type ResolvedMethod,
} from "../dispatch/MethodResolver.js";
import type { RedefinableOperator } from "../../../utils/helpers.js";
import {
  ExecutionCommand,
  BindCommand,
  StepCommand,
} from "../kernel/commands.js";

type OOPEntity = RuntimeClass | RuntimeObject;

/** Bound in a class-side method's scope, so that `super` continues on the class side. */
const CLASS_SIDE = "__CLASS_SIDE__";

/** Bound in a primitive's method scope: the class its receiver was mapped to, where `super` looks up. */
const RECEIVER_CLASS = "__RECEIVER_CLASS__";

type OOPMatch = {
  method: RuntimeFunction;
  holder: RuntimeObject | RuntimeClass;
};

export class ObjectRuntime {
  private readonly resolvers: MethodResolver[];

  constructor(private context: RuntimeContext) {
    this.resolvers = context.config.methodResolvers ?? defaultMethodResolvers();
  }

  /**
   * Asks the language's resolvers, in order, who handles a message: any
   * message to a value that is not an object, and those an object does not
   * understand by itself.
   */
  private resolve(request: DispatchRequest): ResolvedMethod | undefined {
    for (const resolver of this.resolvers) {
      const match = resolver.resolve(request, this.context);
      if (match !== undefined) {
        return match;
      }
    }
    return undefined;
  }
  /**
   * Handles Method Calls (Message Passing).
   * Reuses FunctionRuntime to execute the method body.
   */
  public dispatch(
    receiver: YuValue,
    methodName: string,
    args: YuValue[],
  ): ExecutionCommand {
    if (isRuntimeClass(receiver)) {
      const match = this.findClassMethod(receiver, methodName, args.length);
      if (match !== undefined) {
        return this.applyClassMethod(receiver, match, methodName, args);
      }
      // What the class side does not understand, the language's resolvers may.
      return this.dispatchPrimitive(receiver, methodName, args);
    }
    if (!isRuntimeObject(receiver)) {
      return this.dispatchPrimitive(receiver, methodName, args);
    }

    const chain = this.getResolutionChain(receiver);

    const arity = args.length;
    const arityKey = `${methodName}/${arity}`;
    let match = this.findMethodInChain(chain, arityKey);
    
    if (!match) {
      match = this.findMethodInChain(chain, methodName);
    }

    if (!match) {
      // What the object does not understand, the language's resolvers may.
      const resolved = this.resolve({ receiver, selector: methodName, arity });
      if (resolved !== undefined) {
        return this.runResolved(receiver, resolved, methodName, args);
      }
      return raise(
        error(
          "MethodDispatch",
          `${receiver.className} does not understand '${methodName}'.`,
        ),
      );
    }

    return this.applyMethod(receiver, match, methodName, args);
  }

  /**
   * Runs a method on the environment where its object or class was defined,
   * never on the caller's, with the receiver's scope on top of it.
   */
  private applyMethod(
    receiver: RuntimeObject,
    match: OOPMatch,
    methodName: string,
    args: YuValue[],
  ): ExecutionCommand {
    const definitionEnv = match.method.closure ?? this.context.globalEnv();
    const scope = receiver.createDispatchScope(
      match,
      new YuString(methodName),
      definitionEnv,
      this.constantFieldsOf(receiver),
    );
    return this.context.funcRuntime.apply(match.method.withClosure(scope, match.holder), args);
  }

  /**
   * Runs the method `selector` that `holder` or its hierarchy defines on
   * `receiver`, whatever the receiver's own class is: how a native reuses a
   * generic implementation, as wollok-ts' `invoke` does. Answers undefined if
   * `holder` has no such method.
   */
  public invokeIn(
    holder: RuntimeClass,
    receiver: YuValue,
    selector: string,
    args: YuValue[],
  ): ExecutionCommand | undefined {
    const chain = this.getResolutionChain(holder);
    const match =
      this.findMethodInChain(chain, `${selector}/${args.length}`) ??
      this.findMethodInChain(chain, selector);
    if (match === undefined) {
      return undefined;
    }
    if (isRuntimeObject(receiver)) {
      return this.applyMethod(receiver, match, selector, args);
    }
    return this.applyPrimitiveMethod(
      receiver,
      { kind: "method", method: match.method, holder: match.holder as RuntimeClass, receiverClass: holder },
      selector,
      args,
    );
  }

  /** Runs what a resolver found for a message. */
  private runResolved(
    receiver: YuValue,
    match: ResolvedMethod,
    methodName: string,
    args: YuValue[],
  ): ExecutionCommand {
    if (match.kind === "method") {
      return this.applyPrimitiveMethod(receiver, match, methodName, args);
    }
    return new BindCommand(
      match.impl(receiver, args, this.context),
      (res) => new StepCommand(res),
    );
  }

  /**
   * Runs a method a resolver found for a value that is not an object, on the
   * method's definition environment, as `applyMethod` does for objects. Its
   * scope binds `self` and the method's context, and has no fields.
   */
  private applyPrimitiveMethod(
    receiver: YuValue,
    match: Extract<ResolvedMethod, { kind: "method" }>,
    methodName: string,
    args: YuValue[],
  ): ExecutionCommand {
    const definitionEnv = match.method.closure ?? this.context.globalEnv();
    const context = new Map<string, YuValue>([
      ["self", receiver],
      ["__CONTEXT_CLASS__", match.holder],
      ["__METHOD_NAME__", new YuString(methodName)],
      [RECEIVER_CLASS, match.receiverClass],
    ]);
    const scope = { head: context, tail: definitionEnv };
    return this.context.funcRuntime.apply(match.method.withClosure(scope, match.holder), args);
  }

  /**
   * Runs the constructor of `target` that takes `args`: the one of that arity
   * in the nearest entity of its hierarchy that declares any constructor.
   * Answers the object; what the constructor answers is ignored. With no
   * constructor anywhere, only a call with no arguments is valid.
   */
  public runConstructor(target: RuntimeObject, args: YuValue[]): ExecutionCommand {
    const match = this.findConstructor(this.getResolutionChain(target), args.length);
    if (match === "none") {
      return args.length === 0
        ? new StepCommand(target)
        : this.noConstructor(target.className || target.identifier, args.length);
    }
    if (match === undefined) {
      return this.noConstructor(target.className || target.identifier, args.length);
    }
    return new BindCommand(
      this.applyMethod(target, match, CONSTRUCTOR, args),
      () => new StepCommand(target),
    );
  }

  /**
   * The constructor of `arity` in the first entity of `chain` that declares
   * any, `undefined` if that entity has none of that arity, and `"none"` if no
   * entity declares a constructor.
   */
  private findConstructor(chain: OOPEntity[], arity: number): OOPMatch | undefined | "none" {
    const holder = chain.find((entity) =>
      [...entity.methods.keys()].some((key) => key.startsWith(`${CONSTRUCTOR}/`)),
    );
    if (holder === undefined) {
      return "none";
    }
    const method = methodForKey(holder.methods, constructorKey(arity));
    return method === undefined ? undefined : { method, holder };
  }

  private noConstructor(className: string, arity: number): ExecutionCommand {
    return raise(error("New", `${className} has no constructor with ${arity} parameters.`));
  }

  /**
   * If the language lets objects redefine `operator` (see
   * `InterpreterConfig.operatorSelectors`) and `left` is an object that
   * understands its selector, sends the operation to it as a message.
   * Returns undefined otherwise, so the caller falls back to the native
   * operation.
   */
  public sendOperatorMessage(
    operator: string,
    left: YuValue,
    right: YuValue,
  ): ExecutionCommand | undefined {
    const selectors = this.context.config.operatorSelectors;
    const selector = selectors?.[operator as RedefinableOperator];
    if (selector === undefined || !isRuntimeObject(left)) {
      return undefined;
    }
    const chain = this.getResolutionChain(left);
    const match =
      this.findMethodInChain(chain, `${selector}/1`) ??
      this.findMethodInChain(chain, selector);
    if (match === undefined) {
      return undefined;
    }
    return this.dispatch(left, selector, [right]);
  }

  /**
   * Handles calls to super() or super.method()
   */
  public dispatchSuper(methodName: string, args: YuValue[]): ExecutionCommand {
    const self = this.context.lookup("self");
    const currentHolder = this.context.lookup("__CONTEXT_CLASS__") as OOPEntity;
    const currentMethodName = this.context.lookup("__METHOD_NAME__");

    if (!self || !currentHolder)
      return raise(
        error("dispatchSuper", "'super' used outside of a method context"),
      );

    if (this.context.isDefined(CLASS_SIDE) && isRuntimeClass(self)) {
      return this.superClassMethod(
        self,
        currentHolder as RuntimeClass,
        methodName || (currentMethodName as YuString).toJSON(),
        args,
      );
    }

    // An object looks up from itself; a primitive, from the class it was mapped to.
    const receiverClass = isRuntimeObject(self)
      ? undefined
      : (this.context.lookup(RECEIVER_CLASS) as RuntimeClass);
    const chain = this.getResolutionChain(receiverClass ?? (self as RuntimeObject));
    const currentIndex = chain.findIndex((c) => c === currentHolder);

    if (currentIndex === -1)
      return raise(
        error(
          "dispatchSuper",
          "Execution context not found in hierarchy chain",
        ),
      );

    const remainingChain = chain.slice(currentIndex + 1);

    const baseName = methodName || (currentMethodName as YuString).toJSON();
    if (baseName === CONSTRUCTOR) {
      return this.superConstructor(self, remainingChain, args);
    }
    const arityKey = `${baseName}/${args.length}`;

    let match = this.findMethodInChain(remainingChain, arityKey);

    // Fallback: si no encuentra con aridad, buscar solo por nombre (para compatibilidad)
    if (!match && methodName) {
      match = this.findMethodInChain(remainingChain, methodName);
    }
    if (!match && !methodName) {
      match = this.findMethodInChain(
        remainingChain,
        (currentMethodName as YuString).toJSON(),
      );
    }

    if (!match)
      return raise(error("Super", `Super method '${baseName}' not found`));

    if (receiverClass !== undefined) {
      return this.applyPrimitiveMethod(
        self,
        { kind: "method", method: match.method, holder: match.holder as RuntimeClass, receiverClass },
        baseName,
        args,
      );
    }
    return this.applyMethod(self as RuntimeObject, match, baseName, args);
  }

  /** `super(args)` inside a constructor: the parent's constructor, chosen as `new` does. */
  private superConstructor(
    self: YuValue,
    remainingChain: OOPEntity[],
    args: YuValue[],
  ): ExecutionCommand {
    const match = this.findConstructor(remainingChain, args.length);
    if (match === "none" && args.length === 0) {
      return new StepCommand(YuNil.getInstance());
    }
    if (match === "none" || match === undefined || !isRuntimeObject(self)) {
      return raise(error("Super", `No parent constructor with ${args.length} parameters.`));
    }
    return this.applyMethod(self, match, CONSTRUCTOR, args);
  }

  /**
   * The class-side method `selector` of `receiver` or its superclasses
   * (`selector/arity` first, then `selector`). Mixins are not searched: no
   * language inherits class-side methods from them.
   */
  public findClassMethod(
    receiver: RuntimeClass,
    selector: string,
    arity: number,
  ): OOPMatch | undefined {
    const chain = this.superclassChain(receiver);
    return (
      this.findClassMethodIn(chain, `${selector}/${arity}`) ??
      this.findClassMethodIn(chain, selector)
    );
  }

  private findClassMethodIn(chain: RuntimeClass[], key: string): OOPMatch | undefined {
    for (const holder of chain) {
      const method = methodForKey(holder.classMethods, key);
      if (method !== undefined) return { method, holder };
    }
    return undefined;
  }

  /** `cls`, then its superclass, and so on. */
  private superclassChain(cls: RuntimeClass): RuntimeClass[] {
    const chain: RuntimeClass[] = [];
    let current: RuntimeClass | undefined = cls;
    while (current !== undefined && !chain.includes(current)) {
      chain.push(current);
      current = current.superclass === undefined ? undefined : this.getClassDef(current.superclass);
    }
    return chain;
  }

  /**
   * Runs a class-side method on its definition environment, with `self` bound
   * to the class that received the message. Its scope has no fields.
   */
  private applyClassMethod(
    receiver: RuntimeClass,
    match: OOPMatch,
    methodName: string,
    args: YuValue[],
  ): ExecutionCommand {
    const definitionEnv = match.method.closure ?? this.context.globalEnv();
    const context = new Map<string, YuValue>([
      ["self", receiver],
      ["__CONTEXT_CLASS__", match.holder],
      ["__METHOD_NAME__", new YuString(methodName)],
      [CLASS_SIDE, new YuBoolean(true)],
    ]);
    return this.context.funcRuntime.apply(
      match.method.withClosure({ head: context, tail: definitionEnv }, match.holder),
      args,
    );
  }

  /** `super` inside a class-side method: the same lookup, from the declaring class's superclass. */
  private superClassMethod(
    self: RuntimeClass,
    holder: RuntimeClass,
    selector: string,
    args: YuValue[],
  ): ExecutionCommand {
    const parent = holder.superclass === undefined ? undefined : this.getClassDef(holder.superclass);
    const match = parent && this.findClassMethod(parent, selector, args.length);
    if (match === undefined) {
      return raise(error("Super", `Super class-side method '${selector}' not found`));
    }
    return this.applyClassMethod(self, match, selector, args);
  }

  /** The constant fields of `receiver`, its classes and its mixins. */
  private constantFieldsOf(receiver: RuntimeObject): ReadonlySet<string> {
    return new Set(
      this.getResolutionChain(receiver).flatMap((entity) => [
        ...entity.constantFields,
      ]),
    );
  }

  /**
   * Where methods are looked up, in order: the receiver, then the chain of
   * each of its parents. An entity reached more than once
   * keeps only its last place, after everything that inherits from it.
   */
  public getResolutionChain(receiver: OOPEntity): OOPEntity[] {
    const chain = this.linearize(receiver, new Set());
    return chain.filter((entity, index) => chain.lastIndexOf(entity) === index);
  }
  private linearize(entity: OOPEntity, visiting: Set<OOPEntity>): OOPEntity[] {
    // a class that inherits from itself would loop forever
    if (visiting.has(entity)) {
      return [];
    }
    visiting.add(entity);
    const parents = entity
      .getHierarchy()
      .flatMap((name) => this.linearize(this.getClassDef(name, entity.scope), visiting));
    visiting.delete(entity);
    return [entity, ...parents];
  }
  /** The class `name`, looked up in `scope` when given (a local class), or else here. */
  private getClassDef(name: string, scope?: EnvStack): RuntimeClass {
    const classDef = (scope && lookupIn(scope, name)) ?? this.context.lookup(name);
    if (!isRuntimeClass(classDef))
      throw error(
        "expandClassHierarchy",
        "classDef was expected to be a RuntimeClass",
      );
    return classDef;
  }

  public findMethodInChain(
    chain: Array<OOPEntity>,
    methodName: string,
  ): OOPMatch | undefined {
    for (const holder of chain) {
      const method = methodForKey(holder.methods, methodName);
      if (method !== undefined) return { method, holder };
    }
    return undefined;
  }

  /**
   * Field Access (Get)
   * e.g. self.myField
   */
  public getField(receiver: YuValue, fieldName: string): YuValue {
    if (!isRuntimeObject(receiver))
      throw new InterpreterError("FieldAccess", "Target is not an object");

    if (receiver.hasMethod(fieldName)) return receiver.getMethod(fieldName);
    return receiver.getField(fieldName);
  }

  /**
   * Field Mutation (Set)
   * e.g. self.myField = 10
   */
  public setField(obj: YuValue, fieldName: string, value: YuValue): YuValue {
    if (!this.context.config.mutability)
      throw new InterpreterError(
        "FieldAssignment",
        `Cannot mutate field '${fieldName}': mutability is disabled`,
      );

    const receiver = this.getReceiver(obj);

    if (!isRuntimeObject(receiver))
      throw new InterpreterError("FieldAssignment", "Target is not an object");
    if (this.constantFieldsOf(receiver).has(fieldName)) {
      throw new InterpreterError(
        "FieldAssignment",
        `Cannot reassign constant '${fieldName}'`,
      );
    }

    receiver.setField(fieldName, value);
    return new YuBoolean(true);
  }

  private getReceiver(obj: YuValue): OOPEntity {
    if (isRuntimeObject(obj) || isRuntimeClass(obj)) return obj;
    throw new InterpreterError(
      "ObjectRuntime",
      "Receiver is not an OOP entity",
    );
  }

  public dispatchPrimitive(
    receiver: YuValue,
    methodName: string,
    args: YuValue[],
  ): ExecutionCommand {
    const match = this.resolve({ receiver, selector: methodName, arity: args.length });
    if (match !== undefined) {
      return this.runResolved(receiver, match, methodName, args);
    }

    return raise(
      error(
        "ObjectRuntime.dispatch",
        `Primitive type '${receiver.kind}' does not understand method '${methodName}'.`,
      ),
    );
  }
}

/** The value bound to `name` in `env` or an enclosing frame, if any. */
const lookupIn = (env: EnvStack, name: string): YuValue | undefined => {
  for (let frame: EnvStack | null = env; frame !== null; frame = frame.tail) {
    if (frame.head.has(name)) return frame.head.get(name);
  }
  return undefined;
};

