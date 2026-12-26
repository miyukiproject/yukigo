import wreNativesModule from "wollok-ts/dist/wre/wre.natives.js";
import type { NativeSpecs } from "./bridge.js";

// Node and esbuild agree on handing the CommonJS `module.exports` to a default
// import; the natives live in its `default` export.
const wreNatives = (
  (wreNativesModule as { default?: unknown }).default ?? wreNativesModule
) as { wollok: Record<string, NativeSpecs> };

/**
 * The natives wollok-ts ships for its standard library, flattened from its
 * packages (lang, lib, game, mirror) into one map from class name to natives.
 */
export const upstreamNatives: NativeSpecs = Object.values(
  wreNatives.wollok,
).reduce<NativeSpecs>((all, natives) => ({ ...all, ...natives }), {});
