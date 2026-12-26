import { YuString } from "../primitives/index.js";
import type { RuntimeContext } from "./RuntimeContext.js";

/** Under `stringIdentity: "reference"`, the one string of each literal text, per interpreter (J5). */
const interned = new WeakMap<RuntimeContext, Map<string, YuString>>();

/** The string a literal evaluates to: a shared one per text when the language compares strings by reference. */
export const stringLiteral = (ctx: RuntimeContext, text: string): YuString => {
  if (ctx.config.values?.stringIdentity !== "reference") {
    return new YuString(text);
  }
  const strings = interned.get(ctx) ?? new Map<string, YuString>();
  interned.set(ctx, strings);
  const string = strings.get(text) ?? new YuString(text);
  strings.set(text, string);
  return string;
};
