import { type NativeExtension, StepCommand, YuString } from "yukigo";
import { buildWollokNativeProviders } from "./bridge.js";
import { upstreamNatives } from "./upstream.js";
import { CorePrimitiveExtensions } from "./primitiveExtensions.js";

/**
 * yukigo's own natives for its values as Wollok sees them, keyed by kind.
 * Numbers, strings and booleans have none: they run their lang.wlk class and
 * its upstream natives. The rest are retired as their kinds reach a class.
 */
export const primitiveNatives = new Map<string, NativeExtension>(
  Object.entries(CorePrimitiveExtensions) as [string, NativeExtension][],
);

primitiveNatives.set(
  "Array.printString",
  (arr) => new StepCommand(new YuString(arr.toString())),
);

/** The natives of Wollok's stdlib, then yukigo's own, which win on a shared key. */
export const providers: Map<string, NativeExtension> = buildWollokNativeProviders(upstreamNatives);
for (const [key, impl] of primitiveNatives) {
  providers.set(key, impl);
}
