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
} from "../../primitives/index.js";
import { error, raise } from "../../utils.js";
import { RuntimeContext } from "../RuntimeContext.js";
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
    return this.context.funcRuntime.apply(match.method.withClosure(scope), args);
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
    return this.context.funcRuntime.apply(match.method.withClosure(scope), args);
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
      .flatMap((name) => this.linearize(this.getClassDef(name), visiting));
    visiting.delete(entity);
    return [entity, ...parents];
  }
  private getClassDef(name: string): RuntimeClass {
    const classDef = this.context.lookup(name);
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
    const match = chain.find((def) => def.methods.has(methodName));
    if (!match) return undefined;
    return {
      method: match.methods.get(methodName)!,
      holder: match,
    };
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
