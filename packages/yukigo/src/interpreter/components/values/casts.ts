/**
 * Conversions for `TypeCast` (values.md §3.6). A cast asks the language's
 * `values.cast` hook; these are the conversions the core gives that hook, and
 * `numericCast`, a hook made of them for languages whose casts convert
 * between numeric types and chars.
 */
import type { Type } from "yukigo-ast";
import { SimpleType } from "yukigo-ast";
import { type ExecutionCommand, StepCommand } from "../kernel/commands.js";
import { YuChar, YuNumber, type YuValue } from "../../primitives/index.js";
import type { RuntimeContext } from "../RuntimeContext.js";
import type { NumericDomain, Raw } from "./domains.js";

/** `values.cast`: the value `value` converted to `type`, or an error. */
export type CastHook = (value: YuValue, type: Type, ctx: RuntimeContext) => ExecutionCommand;

/** A real's integral part, saturated to `[low, high]`; NaN is 0. */
const saturated = (n: number, [low, high]: readonly [Raw, Raw]): Raw => {
  if (Number.isNaN(n)) {
    return 0;
  }
  if (n <= low) {
    return low;
  }
  return n >= high ? high : Math.trunc(n);
};

/**
 * A number in the domain `domain`. A real becomes an integer by truncating
 * toward zero; out of a bounded type's range it saturates (`saturate`, Java's
 * rule for a cast from `double`) or wraps. NaN and the infinities wrap to 0.
 * An integer narrows by wrapping, as two's complement does.
 */
export const toNumericType = (value: YuNumber, domain: NumericDomain, saturate = false): YuNumber => {
  const { raw } = value;
  const fromReal = !value.domain.integral && domain.integral;
  return new YuNumber(fromReal && typeof raw === "number" ? truncated(raw, domain, saturate) : raw, domain);
};

/** A real as an integer of `domain`: saturated to its bounds, or with NaN and the infinities as 0. */
function truncated(n: number, domain: NumericDomain, saturate: boolean): Raw {
  const { bounds } = domain;
  if (saturate && bounds !== undefined) {
    return saturated(n, bounds);
  }
  return Number.isFinite(n) ? n : 0;
}

/** The char whose UTF-16 code unit is `n`, truncated and wrapped to 16 bits. */
export const charOf = (n: YuNumber): YuChar => {
  const code = Number.isFinite(n.value) ? Math.trunc(n.value) : 0;
  return new YuChar(String.fromCharCode(((code % 65536) + 65536) % 65536));
};

/** A char's UTF-16 code unit, as a number of `domain`. */
export const codeOf = (c: YuChar, domain: NumericDomain): YuNumber => new YuNumber(c.value.charCodeAt(0), domain);

/** The options of `numericCast`. */
export interface NumericCastOptions {
  /** Whether a real out of a bounded type's range saturates (Java) instead of wrapping. */
  saturate?: boolean;
  /** The name of the type that casts to a char (Java's `char`). */
  charType?: string;
}

/** A simple type's name; any other type names nothing a cast converts to. */
const typeName = (type: Type): string => (type instanceof SimpleType ? type.value : "");

/** A number or a char converted to the numeric type `domain`, any other value left as it is. */
const toDomain = (value: YuValue, domain: NumericDomain, saturate: boolean): YuValue => {
  if (value instanceof YuNumber) {
    return toNumericType(value, domain, saturate);
  }
  return value instanceof YuChar ? codeOf(value, domain) : value;
};

/**
 * A cast hook: to a declared numeric type, a number converts with
 * `toNumericType` and a char becomes its code; to `charType`, a number becomes
 * a char. A cast to any other type leaves the value as it is.
 */
export const numericCast =
  ({ saturate = false, charType }: NumericCastOptions = {}): CastHook =>
  (value, type, ctx) => {
    const name = typeName(type);
    if (name === charType && value instanceof YuNumber) {
      return new StepCommand(charOf(value));
    }
    const domain = ctx.numbers.find(name);
    return new StepCommand(domain === undefined ? value : toDomain(value, domain, saturate));
  };
