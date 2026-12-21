/**
 * How a value is written as text (values.md §3.8): the language's `display`
 * for the values it writes its own way, the core's text for the rest, and the
 * elements of a list, tuple, set, map or data value written the same way.
 */
import { YuData, YuArray, YuMap, type YuValue } from "../../primitives/index.js";
import type { RuntimeContext } from "../RuntimeContext.js";

type Compound = YuArray | YuMap | YuData;

const isCompound = (value: YuValue): value is Compound =>
  value instanceof YuArray || value instanceof YuMap || value instanceof YuData;

/** How the language writes a value, nested values included. */
export const displayText = (value: YuValue, ctx: RuntimeContext): string => {
  const { display } = ctx.config;
  const seen = new Set<YuValue>();
  const show = (current: YuValue): string => {
    const own = display?.(current, show);
    if (own !== undefined) {
      return own;
    }
    if (!isCompound(current) || seen.has(current)) {
      return current.toString();
    }
    seen.add(current);
    const text = current.write(show);
    seen.delete(current);
    return text;
  };
  return show(value);
};
