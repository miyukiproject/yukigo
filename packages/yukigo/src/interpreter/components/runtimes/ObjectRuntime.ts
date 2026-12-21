import { classFieldFrames, declaringClass } from "../classState.js";
import { methodForKey } from "./arity.js";
import { Return, Send, Sequence, SymbolPrimitive, UnguardedBody, VariablePattern, type Visibility } from "yukigo-ast";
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
  YuData,
  OOPEntity,
  OOPMatch,
} from "../../primitives/index.js";
import { error, raise, type EnvStack } from "../../utils.js";
import { RuntimeContext } from "../RuntimeContext.js";
import { CONSTRUCTOR, constructorKey, methodKey } from "./constructorKey.js";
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

/** Bound in a class-side method's scope, so that `super` continues on the class side. */
const CLASS_SIDE = "__CLASS_SIDE__";

/** Bound in a primitive's method scope: the class its receiver was mapped to, where `super` looks up. */
const RECEIVER_CLASS = "__RECEIVER_CLASS__";

/** How a message is sent: the overload the language chose, and whether it is sent to self with no receiver written. */
export interface DispatchOptions {
  signature?: string;
  /** A message to self an inner instance does not understand goes on to its enclosing instance. */
  toSelf?: boolean;
}

/** The outermost class `entity` is declared in, or itself. */
const outermost = (entity: OOPEntity): OOPEntity =>
  isRuntimeClass(entity) && entity.enclosing !== undefined ? outermost(entity.enclosing) : entity;

/** Whether two classes are nestmates: declared in the same outermost class, so they share private access. */
const sameNest = (a: OOPEntity, b: OOPEntity): boolean =>
  isRuntimeClass(a) && isRuntimeClass(b) && (a.enclosing !== undefined || b.enclosing !== undefined) && outermost(a) === outermost(b);

export class ObjectRuntime {
  private readonly resolvers: MethodResolver[];

  constructor(private readonly context: RuntimeContext) {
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
    options: DispatchOptions = {},
  ): ExecutionCommand {
    const { signature } = options;
    if (isRuntimeClass(receiver)) {
      const match = this.findClassMethod(receiver, methodName, args.length, signature);
      if (match !== undefined) {
        return (
          this.checkAccess("Send", methodName, match.method.visibility, match.holder) ??
          this.applyClassMethod(receiver, match, methodName, args)
        );
      }
      // What the class side does not understand, the language's resolvers may.
      return this.dispatchPrimitive(receiver, methodName, args);
    }
    if (!isRuntimeObject(receiver)) {
      return this.dispatchPrimitive(receiver, methodName, args);
    }
    return this.dispatchToObject(receiver, methodName, args, options);
  }

  /** `dispatch` to an object: its overload, else any method of that name, else its enclosing instance's or a resolver's. */
  private dispatchToObject(
    receiver: RuntimeObject,
    methodName: string,
    args: YuValue[],
    options: DispatchOptions,
  ): ExecutionCommand {
    const chain = this.getResolutionChain(receiver);
    const arity = args.length;
    const match =
      this.findOverload(chain, methodName, arity, options.signature) ?? this.findMethodInChain(chain, methodName);

    if (match === undefined && options.toSelf === true && receiver.outer !== undefined) {
      // A message to self that an inner instance does not understand goes to
      // its enclosing instance, as the language resolves unqualified calls.
      return this.dispatch(receiver.outer, methodName, args, options);
    }

    if (match === undefined) {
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

    return (
      this.checkAccess("Send", methodName, match.method.visibility, match.holder) ??
      this.applyMethod(receiver, match, methodName, args)
    );
  }

  /**
   * Fails when the running code cannot reach a member that `holder` declares
   * with `visibility`: a private one only from methods `holder` holds, a
   * protected one also from its subclasses'. The running method's holder is
   * the one its dispatch bound, so a closure inside a method has its access.
   */
  private checkAccess(
    context: string,
    member: string,
    visibility: Visibility | undefined,
    holder: OOPEntity,
  ): ExecutionCommand | undefined {
    if (visibility === undefined) return undefined;
    const caller = this.context.isDefined("__CONTEXT_CLASS__")
      ? (this.context.lookup("__CONTEXT_CLASS__") as OOPEntity)
      : undefined;
    if (caller !== undefined && this.mayAccess(caller, holder, visibility)) {
      return undefined;
    }
    return raise(error(context, `'${member}' is ${visibility} in ${holder.identifier}`));
  }

  /** Whether code of `caller` reaches a member of `holder`: its own, a nestmate's, or a protected one it inherits. */
  private mayAccess(caller: OOPEntity, holder: OOPEntity, visibility: Visibility): boolean {
    return (
      caller === holder ||
      sameNest(caller, holder) ||
      (visibility === "protected" && this.getResolutionChain(caller).includes(holder))
    );
  }

  /** The entity of `receiver`'s chain that declares the field `name` private or protected, if any. */
  private fieldAccessCheck(receiver: RuntimeObject, name: string): ExecutionCommand | undefined {
    const holder = this.getResolutionChain(receiver).find((entity) => entity.fieldVisibility.has(name));
    return holder && this.checkAccess("FieldAccess", name, holder.fieldVisibility.get(name), holder);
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
    const fieldsInScope = this.context.config.implicitSelf ?? true;
    const scope = receiver.createDispatchScope(
      match,
      new YuString(methodName),
      fieldsInScope ? this.enclosingFrames(receiver.outer, definitionEnv) : definitionEnv,
      this.constantFieldsOf(receiver),
      fieldsInScope,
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
  public runConstructor(target: RuntimeObject, args: YuValue[], signature?: string): ExecutionCommand {
    const match = this.findConstructor(this.getResolutionChain(target), args.length, signature);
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
  private findConstructor(chain: OOPEntity[], arity: number, signature?: string): OOPMatch | undefined | "none" {
    const holder = chain.find((entity) =>
      [...entity.methods.keys()].some((key) => key.startsWith(`${CONSTRUCTOR}/`)),
    );
    if (holder === undefined) {
      return "none";
    }
    const method =
      (signature === undefined ? undefined : holder.methods.get(constructorKey(arity, signature))) ??
      methodForKey(holder.methods, constructorKey(arity));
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
    if (selector === undefined) {
      return undefined;
    }
    if (left instanceof YuData) {
      return this.applyOperatorFunction(selector, left, right);
    }
    if (!isRuntimeObject(left)) {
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
   * A data value has no methods: the operator is the function of the
   * selector's name, if the program or the language defines one, as a
   * Haskell instance defines `==`.
   */
  private applyOperatorFunction(selector: string, left: YuValue, right: YuValue): ExecutionCommand | undefined {
    if (!this.context.isDefined(selector)) {
      return undefined;
    }
    const operation = this.context.lookup(selector);
    return operation instanceof RuntimeFunction
      ? this.context.funcRuntime.applyArguments(operation, [left, right])
      : undefined;
  }

  /**
   * Handles calls to super() or super.method()
   */
  public dispatchSuper(methodName: string, args: YuValue[], signature?: string): ExecutionCommand {
    const self = this.context.lookup("self");
    const currentHolder = this.context.lookup("__CONTEXT_CLASS__") as OOPEntity;
    const currentMethodName = this.context.lookup("__METHOD_NAME__");

    if (!self || !currentHolder)
      return raise(
        error("dispatchSuper", "'super' used outside of a method context"),
      );

    if (this.context.isDefined(CLASS_SIDE) && isRuntimeClass(self)) {
      return this.superClassMethod(self, currentHolder as RuntimeClass, {
        selector: methodName || (currentMethodName as YuString).toJSON(),
        args,
        signature,
      });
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
      return this.superConstructor(self, remainingChain, args, signature);
    }

    let match = this.findOverload(remainingChain, baseName, args.length, signature);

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
    signature?: string,
  ): ExecutionCommand {
    const match = this.findConstructor(remainingChain, args.length, signature);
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
    signature?: string,
  ): OOPMatch | undefined {
    const chain = this.superclassChain(receiver);
    return (
      (signature === undefined ? undefined : this.findClassMethodIn(chain, methodKey(selector, arity, signature))) ??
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
    // The class fields of the method's class and its superclasses are in scope, as bare names.
    const scope = classFieldFrames(this.superclassChain(match.holder as RuntimeClass), { head: context, tail: definitionEnv });
    return this.context.funcRuntime.apply(match.method.withClosure(scope, match.holder), args);
  }

  /** `super` inside a class-side method: the same lookup, from the declaring class's superclass. */
  private superClassMethod(
    self: RuntimeClass,
    holder: RuntimeClass,
    { selector, args, signature }: { selector: string; args: YuValue[]; signature?: string },
  ): ExecutionCommand {
    const parent = holder.superclass === undefined ? undefined : this.getClassDef(holder.superclass);
    const match = parent === undefined ? undefined : this.findClassMethod(parent, selector, args.length, signature);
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
    const parents = this.parentsOf(entity)
      .flatMap((name) => this.linearize(this.getClassDef(name, entity.scope), visiting));
    visiting.delete(entity);
    return [entity, ...parents];
  }
  /**
   * The names of `entity`'s parents in lookup order: its mixins, then its
   * superclass (or class), unless the language puts the superclass first.
   */
  private parentsOf(entity: OOPEntity): string[] {
    const parents = entity.getHierarchy();
    if (this.context.config.linearization !== "superclass-first") return parents;
    const own = isRuntimeClass(entity) ? entity.superclass : entity.className || undefined;
    return own === undefined ? parents : [own, ...parents.slice(0, -1)];
  }

  /** The class `name`, looked up in `scope` when given (a local class), or else here. */
  private getClassDef(name: string, scope?: EnvStack): RuntimeClass {
    const classDef = (scope === undefined ? undefined : lookupIn(scope, name)) ?? this.context.lookup(name);
    if (!isRuntimeClass(classDef))
      throw error(
        "expandClassHierarchy",
        "classDef was expected to be a RuntimeClass",
      );
    return classDef;
  }

  /**
   * The method `selector` of `arity` along `chain`: the overload `signature`
   * names, if given, anywhere in the chain first; then the one of that arity.
   */
  private findOverload(chain: OOPEntity[], selector: string, arity: number, signature?: string): OOPMatch | undefined {
    const overload = signature === undefined ? undefined : this.findExact(chain, methodKey(selector, arity, signature));
    return overload ?? this.findMethodInChain(chain, `${selector}/${arity}`);
  }

  private findExact(chain: OOPEntity[], key: string): OOPMatch | undefined {
    for (const holder of chain) {
      const method = holder.methods.get(key);
      if (method !== undefined) {
        return { method, holder };
      }
    }
    return undefined;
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
   * `receiver.name` (a `FieldAccess`): the receiver's field, else a method it
   * understands of that name, bound to it (found through its whole chain, or
   * the class side for a class).
   */
  public readField(receiver: YuValue, name: string): ExecutionCommand {
    if (isRuntimeObject(receiver)) {
      const denied = this.fieldAccessCheck(receiver, name);
      if (denied !== undefined) return denied;
      const value = receiver.fields.get(name);
      if (value !== undefined) return new StepCommand(value);
      const arity = this.arityOf(this.getResolutionChain(receiver).map((e) => e.methods), name);
      if (arity !== undefined) return new StepCommand(boundMethod(receiver, name, arity, this.context.globalEnv()));
      return raise(error("FieldAccess", `${receiver.className || receiver.identifier} has no field '${name}'`));
    }
    if (isRuntimeClass(receiver)) {
      const holder = declaringClass(this.superclassChain(receiver), name);
      if (holder !== undefined) {
        return (
          this.checkAccess("FieldAccess", name, holder.classFieldVisibility.get(name), holder) ??
          new StepCommand(holder.classFields.get(name) ?? YuNil.getInstance())
        );
      }
      const member = this.memberClass(receiver, name);
      if (member !== undefined) return new StepCommand(member);
      const arity = this.arityOf(this.superclassChain(receiver).map((c) => c.classMethods), name);
      if (arity !== undefined) return new StepCommand(boundMethod(receiver, name, arity, this.context.globalEnv()));
      return raise(error("FieldAccess", `${receiver.identifier} has no field '${name}'`));
    }
    return raise(error("FieldAccess", "Target is not an object"));
  }

  /**
   * `receiver.name = value`: assigns the receiver's field and answers the
   * value. A field it does not declare is created when the language's objects
   * are open (`openObjects`), and is an error otherwise.
   */
  public writeField(receiver: YuValue, name: string, value: YuValue): ExecutionCommand {
    if (!this.context.config.mutability) {
      return raise(error("FieldAccess", `Cannot mutate field '${name}': mutability is disabled`));
    }
    if (isRuntimeClass(receiver)) {
      return this.writeClassField(receiver, name, value);
    }
    if (!isRuntimeObject(receiver)) {
      return raise(error("FieldAccess", "Target is not an object"));
    }
    return this.fieldAccessCheck(receiver, name) ?? this.writeObjectField(receiver, name, value);
  }

  /** `o.name = value` once access is granted: a constant is refused, an undeclared field needs open objects. */
  private writeObjectField(receiver: RuntimeObject, name: string, value: YuValue): ExecutionCommand {
    if (this.constantFieldsOf(receiver).has(name)) {
      return raise(error("FieldAccess", `Cannot reassign constant '${name}'`));
    }
    if (!receiver.hasField(name) && this.context.config.openObjects !== true) {
      return raise(error("FieldAccess", `${receiver.className === "" ? receiver.identifier : receiver.className} has no field '${name}'`));
    }
    receiver.fields.set(name, value);
    return new StepCommand(value);
  }

  /** `C.name = value`: assigns the class field `name` of `receiver` or the superclass that declares it. */
  private writeClassField(receiver: RuntimeClass, name: string, value: YuValue): ExecutionCommand {
    const holder = declaringClass(this.superclassChain(receiver), name);
    if (holder === undefined) {
      return raise(error("FieldAccess", `${receiver.identifier} has no field '${name}'`));
    }
    const denied = this.checkAccess("FieldAccess", name, holder.classFieldVisibility.get(name), holder);
    if (denied !== undefined) {
      return denied;
    }
    if (holder.classConstantFields.has(name)) {
      return raise(error("FieldAccess", `Cannot reassign constant '${name}'`));
    }
    holder.classFields.set(name, value);
    return new StepCommand(value);
  }

  /** The member class `name` of `owner` or of a superclass of it. */
  public memberClass(owner: RuntimeClass, name: string): RuntimeClass | undefined {
    return this.superclassChain(owner)
      .map((cls) => cls.memberClasses.get(name))
      .find((member) => member !== undefined);
  }

  /** The class of an instance, found where the instance was created. */
  public classOf(instance: RuntimeObject): RuntimeClass | undefined {
    return instance.className === "" ? undefined : this.getClassDef(instance.className, instance.scope);
  }

  /**
   * The instance an instance of the inner class `cls` belongs to when created
   * here: the running `self`, or the instance it belongs to, and so on
   * outward, whichever is an instance of `cls`'s enclosing class.
   */
  public enclosingInstance(cls: RuntimeClass): RuntimeObject | undefined {
    const self = this.context.isDefined("self") ? this.context.lookup("self") : undefined;
    return cls.enclosing === undefined || self === undefined || !isRuntimeObject(self)
      ? undefined
      : this.outward(self, cls.enclosing);
  }

  /** The member class `name` of a class, or of an object's class. */
  public memberClassOf(owner: YuValue, name: string): RuntimeClass | undefined {
    const cls = isRuntimeClass(owner) ? owner : isRuntimeObject(owner) ? this.classOf(owner) : undefined;
    return cls === undefined ? undefined : this.memberClass(cls, name);
  }

  /** The enclosing instance of the running inner instance: the nearest, or the nearest of class `className`. */
  public outerSelf(className?: string): ExecutionCommand {
    const self = this.context.isDefined("self") ? this.context.lookup("self") : undefined;
    const outer = self !== undefined && isRuntimeObject(self) ? self.outer : undefined;
    const found = className === undefined ? outer : this.outward(outer, this.getClassDef(className));
    return found === undefined
      ? raise(error("OuterSelf", `No enclosing instance${className === undefined ? "" : ` of ${className}`}.`))
      : new StepCommand(found);
  }

  /** `instance` or the first instance it belongs to, outward, that is an instance of `cls`. */
  public outward(instance: RuntimeObject | undefined, cls: OOPEntity): RuntimeObject | undefined {
    for (let candidate = instance; candidate !== undefined; candidate = candidate.outer) {
      if (this.getResolutionChain(candidate).includes(cls)) {
        return candidate;
      }
    }
    return undefined;
  }

  /**
   * The fields of `outer` and of the instances it belongs to, outward, as
   * scope frames on top of `tail`: what an inner instance's methods read as
   * bare names after its own fields.
   */
  private enclosingFrames(outer: RuntimeObject | undefined, tail: EnvStack): EnvStack {
    return outer === undefined
      ? tail
      : { head: outer.fields, constants: this.constantFieldsOf(outer), tail: this.enclosingFrames(outer.outer, tail) };
  }

  /** The arity of the first method named `selector` in `tables`, in lookup order. */
  private arityOf(tables: ReadonlyMap<string, RuntimeFunction>[], selector: string): number | undefined {
    for (const methods of tables) {
      for (const [key, method] of methods) {
        if (key.slice(0, key.lastIndexOf("/")) === selector) {
          return method.arity;
        }
      }
    }
    return undefined;
  }

  /**
   * An operator the core's table does not accept on two values, as a message
   * to a primitive left operand whose language understands its selector:
   * Wollok's `[1] + [2]` runs lang.wlk's `Collection.+`. Undefined when the
   * language has no such selector or method, so the core's error stands.
   */
  public sendPrimitiveOperator(operator: string, left: YuValue, right: YuValue): ExecutionCommand | undefined {
    const selector = this.context.config.operatorSelectors?.[operator as RedefinableOperator];
    if (selector === undefined || !isPlainValue(left)) {
      return undefined;
    }
    const match = this.resolve({ receiver: left, selector, arity: 1 });
    return match === undefined ? undefined : this.runResolved(left, match, selector, [right]);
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

/** A value that is neither an object nor a data value: a primitive, whose methods are its language's resolvers'. */
const isPlainValue = (value: YuValue): boolean => !isRuntimeObject(value) && !(value instanceof YuData);

/** The value bound to `name` in `env` or an enclosing frame, if any. */
export const lookupIn = (env: EnvStack, name: string): YuValue | undefined => {
  for (let frame: EnvStack | null = env; frame !== null; frame = frame.tail) {
    if (frame.head.has(name)) {
      return frame.head.get(name);
    }
  }
  return undefined;
};


const BOUND_RECEIVER = "__bound_receiver";

/** A function that sends `selector` to `receiver` with its arguments: a method read as a value. */
const boundMethod = (receiver: YuValue, selector: string, arity: number, globals: EnvStack): RuntimeFunction => {
  const params = Array.from({ length: arity }, (_, i) => new SymbolPrimitive(`__arg${i}`));
  const send = new Send(new SymbolPrimitive(BOUND_RECEIVER), new SymbolPrimitive(selector), params);
  const equation = {
    patterns: params.map((p) => new VariablePattern(p)),
    body: new UnguardedBody(new Sequence([new Return(send)])),
  };
  const closure = { head: new Map<string, YuValue>([[BOUND_RECEIVER, receiver]]), tail: globals };
  return new RuntimeFunction(arity, [equation], selector, undefined, closure);
};
