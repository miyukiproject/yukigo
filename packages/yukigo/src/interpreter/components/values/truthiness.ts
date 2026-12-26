/**
 * How a language reads a value as a condition: a boolean is
 * itself, and any other value is what `values.truthy` answers, or not a
 * condition without the hook.
 */
import { YuBoolean, type YuValue } from "../../primitives/index.js";
import type { RuntimeContext } from "../RuntimeContext.js";

/** The value as a condition, or `undefined` when it is not one. */
export const truthOf = (value: YuValue, ctx: RuntimeContext): boolean | undefined =>
  value instanceof YuBoolean ? value.value : ctx.config.values?.truthy?.(value);
