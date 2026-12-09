/**
 * How the core finds who handles a message sent to a value that is not an object.
 * See docs/design/method-dispatch.md.
 */
import type { YuValue } from "../../primitives/index.js";
import type { NativeExtension } from "../../utils.js";
import type { RuntimeContext } from "../RuntimeContext.js";

/** A message sent to a value that is not an object. */
export interface DispatchRequest {
  receiver: YuValue;
  selector: string;
  arity: number;
}

/** What handles a message. */
export type ResolvedMethod =
  /** Implemented in TypeScript, with the `NativeExtension` signature. */
  { kind: "native"; impl: NativeExtension };

/**
 * Finds the method that handles a message, or answers `undefined` to let the
 * next resolver of the chain try. It only finds the method: the core runs it.
 */
export interface MethodResolver {
  resolve(request: DispatchRequest, ctx: RuntimeContext): ResolvedMethod | undefined;
}

/** Looks the message up in the language's natives, as `"<kind>.<selector>"` (e.g. `"Array.map"`). */
export const nativeResolver = (): MethodResolver => ({
  resolve: ({ receiver, selector }, ctx) => {
    const impl = ctx.config.nativeProviders.get(`${receiver.kind}.${selector}`);
    return impl && { kind: "native", impl };
  },
});

/** The chain used when a language configures none: its natives, as before resolvers existed. */
export const defaultMethodResolvers = (): MethodResolver[] => [nativeResolver()];
