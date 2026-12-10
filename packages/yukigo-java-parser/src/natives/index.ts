/** Every native of the package, keyed as the prelude's native bodies name them. */
import type { NativeExtension } from "yukigo";
import { arrayIntrinsics } from "./arrays.js";
import { characterNatives } from "./characters.js";
import { listNatives, mapNatives } from "./collections.js";
import { objectIntrinsics, objectNatives } from "./objects.js";
import { mathNatives, numberIntrinsics } from "./numbers.js";
import { stringNatives } from "./strings.js";

const intrinsics = { ...numberIntrinsics, ...objectIntrinsics, ...arrayIntrinsics };

const intrinsicArity: Readonly<Record<string, number>> = {
  "#i32": 1, "#d2i": 1, "#d2l": 1, "#i2s": 1, "#i2b": 1, "#i2c": 1, "#c2i": 1, "#not": 1, "#str": 1,
  "#dstr": 1, "#println": 1, "#print": 1, "#alen": 1, "#setField": 3, "#aset": 3,
};

/** The intrinsics, native functions named `#name` that lowering calls, with their arities. */
export const intrinsicArities: ReadonlyMap<string, number> = new Map(
  Object.keys(intrinsics).map((name) => [name, intrinsicArity[name] ?? 2]),
);

export const javaNatives: ReadonlyMap<string, NativeExtension> = new Map(
  Object.entries({
    ...intrinsics,
    ...mathNatives,
    ...characterNatives,
    ...stringNatives,
    ...objectNatives,
    ...listNatives,
    ...mapNatives,
  }),
);
