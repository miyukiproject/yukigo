/**
 * How the core finds who handles a message sent to a value that is not an object.
 * See docs/design/method-dispatch.md.
 */
import {
  isRuntimeClass,
  isRuntimeObject,
  type RuntimeClass,
  type RuntimeFunction,
  type YuValue,
} from "../../primitives/index.js";
import type { NativeExtension } from "../../utils.js";
import { StepCommand } from "../kernel/commands.js";
import type { RuntimeContext } from "../RuntimeContext.js";

/** A message sent to a value that is not an object, or that an object does not understand by itself. */
export interface DispatchRequest {
  receiver: YuValue;
  selector: string;
  arity: number;
}

/** What handles a message. */
export type ResolvedMethod =
  /** Implemented in TypeScript, with the `NativeExtension` signature. */
  | { kind: "native"; impl: NativeExtension }
  /**
   * Written in the language: `method`, found in `holder`, runs with `self`
   * bound to the receiver. `receiverClass` is the class the receiver was
   * mapped to, where `super` continues the lookup.
   */
  | {
      kind: "method";
      method: RuntimeFunction;
      holder: RuntimeClass;
      receiverClass: RuntimeClass;
    };

/**
 * Finds the method that handles a message, or answers `undefined` to let the
 * next resolver of the chain try. It only finds the method: the core runs it.
 */
export interface MethodResolver {
  resolve(request: DispatchRequest, ctx: RuntimeContext): ResolvedMethod | undefined;
}

/**
 * Looks the message up as `"<kind>.<selector>"` (e.g. `"Array.map"`) in
 * `natives`, or in all the language's natives when not given. A language whose
 * natives also hold the natives of its classes passes only the ones meant for
 * primitives, so a class native is reached through its class's method.
 */
export const nativeResolver = (
  natives?: ReadonlyMap<string, NativeExtension>,
): MethodResolver => ({
  resolve: ({ receiver, selector }, ctx) => {
    const impl = (natives ?? ctx.config.nativeProviders).get(`${receiver.kind}.${selector}`);
    return impl && { kind: "native", impl };
  },
});

/**
 * The class a value is mapped to: a record from kind to class name
 * (`{ Number: "Number", Array: "List" }`), or a function for what a record
 * cannot express. `undefined` means the value has no class.
 */
export type ClassOf =
  | Readonly<Record<string, string>>
  | ((value: YuValue) => string | undefined);

const classNameOf = (classOf: ClassOf, value: YuValue): string | undefined => {
  if (typeof classOf === "function") {
    return classOf(value);
  }
  return Object.hasOwn(classOf, value.kind) ? classOf[value.kind] : undefined;
};

/**
 * Looks the message up in the class the language maps the value to, and its
 * hierarchy, as for objects: `selector/arity` first, then `selector`. A value
 * with no class, or mapped to a name that is not a global class, is left to
 * the next resolver.
 */
export const classResolver = (classOf: ClassOf): MethodResolver => ({
  resolve: ({ receiver, selector, arity }, ctx) => {
    const name = classNameOf(classOf, receiver);
    if (name === undefined) {
      return undefined;
    }
    const receiverClass = ctx.globalEnv().head.get(name);
    if (receiverClass === undefined || !isRuntimeClass(receiverClass)) {
      return undefined;
    }
    const chain = ctx.objRuntime.getResolutionChain(receiverClass);
    const match =
      ctx.objRuntime.findMethodInChain(chain, `${selector}/${arity}`) ??
      ctx.objRuntime.findMethodInChain(chain, selector);
    if (match === undefined) {
      return undefined;
    }
    return {
      kind: "method",
      method: match.method,
      holder: match.holder as RuntimeClass,
      receiverClass,
    };
  },
});

/**
 * Answers a message an object does not understand with its class's class-side
 * method, as Java and Python do: the message is sent to the class, so `self`
 * is the class. Only instances have a class; a named object is left alone.
 */
export const classSideResolver = (): MethodResolver => ({
  resolve: ({ receiver, selector, arity }, ctx) => {
    if (!isRuntimeObject(receiver) || receiver.origin !== "instance") {
      return undefined;
    }
    const cls = ctx.globalEnv().head.get(receiver.className);
    if (cls === undefined || !isRuntimeClass(cls)) {
      return undefined;
    }
    if (ctx.objRuntime.findClassMethod(cls, selector, arity) === undefined) {
      return undefined;
    }
    return { kind: "native", impl: (_self, args) => ctx.objRuntime.dispatch(cls, selector, args) };
  },
});

/** Answers any message sent to nil with nil. */
export const nilResolver = (): MethodResolver => ({
  resolve: ({ receiver }) =>
    receiver.isNil
      ? { kind: "native", impl: (self) => new StepCommand(self) }
      : undefined,
});

/**
 * The chain used when a language configures none, as the core behaved before
 * resolvers existed: the natives, and nil answering nil.
 */
export const defaultMethodResolvers = (): MethodResolver[] => [nativeResolver(), nilResolver()];
