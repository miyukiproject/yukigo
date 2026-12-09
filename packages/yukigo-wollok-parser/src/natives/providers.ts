import { type NativeExtension, StepCommand, YuBoolean, YuString } from "yukigo";
import { buildWollokNativeProviders } from "./bridge.js";
import { upstreamNatives } from "./upstream.js";
import { CorePrimitiveExtensions } from "./primitiveExtensions.js";

/**
 * yukigo's own natives for its values as Wollok sees them, keyed by kind. They
 * answer a primitive before its lang.wlk class does, while they are retired.
 */
export const primitiveNatives = new Map<string, NativeExtension>(
  Object.entries(CorePrimitiveExtensions) as [string, NativeExtension][],
);

primitiveNatives.set(
  "Number.printString",
  (rec) => new StepCommand(new YuString(String(rec.toJSON()))),
);
primitiveNatives.set(
  "String.printString",
  (rec) => new StepCommand(new YuString(String(rec.toJSON()))),
);
primitiveNatives.set(
  "Boolean.printString",
  (rec) => new StepCommand(new YuString(String(rec.toJSON()))),
);
primitiveNatives.set(
  "Array.printString",
  (arr) => new StepCommand(new YuString(arr.toString())),
);
primitiveNatives.set(
  "Number.equals",
  (rec, args) =>
    new StepCommand(new YuBoolean(rec.toJSON() === args[0].toJSON())),
);
primitiveNatives.set(
  "String.contains",
  (rec, args) =>
    new StepCommand(new YuBoolean(String(rec.toJSON()).includes(String(args[0].toJSON())))),
);

/** The natives of Wollok's stdlib, then yukigo's own, which win on a shared key. */
export const providers: Map<string, NativeExtension> = buildWollokNativeProviders(upstreamNatives);
for (const [key, impl] of primitiveNatives) {
  providers.set(key, impl);
}
