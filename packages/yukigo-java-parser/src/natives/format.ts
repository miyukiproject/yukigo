/** How Java writes values as text: `String.valueOf` and `Double.toString`. */
import {
  type ExecutionCommand,
  isRuntimeObject,
  type RuntimeContext,
  YuArray,
  YuBoolean, 
  YuChar,
  YuNumber,
  YuString,
  type YuValue,
} from "yukigo";
import { text } from "./support.js";

/** `Double.toString`: always a decimal point, and scientific notation outside [10^-3, 10^7). */
export const formatDouble = (value: number): string => {
  if (!Number.isFinite(value)) {
    return nonFinite(value);
  }
  return isScientific(Math.abs(value)) ? scientific(value) : withDecimals(Object.is(value, -0) ? "-0" : String(value));
};

/**
 * `Float.toString`: as a double, with the fewest significant digits that read
 * back as the same 32-bit float (`0.3`, not `0.30000001192092896`).
 */
export const formatFloat = (value: number): string => {
  if (!Number.isFinite(value)) {
    return nonFinite(value);
  }
  for (let digits = 1; digits < 9; digits++) {
    const shortest = Number(value.toPrecision(digits));
    if (Math.fround(shortest) === value) {
      return formatDouble(shortest);
    }
  }
  return formatDouble(Number(value.toPrecision(9)));
};

const nonFinite = (value: number): string => {
  if (Number.isNaN(value)) {
    return "NaN";
  }
  return value > 0 ? "Infinity" : "-Infinity";
};

const isScientific = (magnitude: number): boolean => magnitude !== 0 && (magnitude < 1e-3 || magnitude >= 1e7);

const withDecimals = (digits: string): string => (digits.includes(".") ? digits : `${digits}.0`);

const scientific = (value: number): string => {
  const [mantissa, exponent] = value.toExponential().split("e");
  return `${withDecimals(mantissa)}E${exponent.replace("+", "")}`;
};

const identities = new WeakMap<object, number>();
let nextIdentity = 0x1b6d3586;

/** A stable number per object, as `Object.hashCode` gives. */
export const identityHash = (value: object): number => {
  const known = identities.get(value);
  if (known !== undefined) {
    return known;
  }
  nextIdentity = (nextIdentity * 31 + 7) % 0x7fffffff;
  identities.set(value, nextIdentity);
  return nextIdentity;
};

const arrayText = (value: YuArray): string => `[Ljava.lang.Object;@${identityHash(value).toString(16)}`;

/**
 * `String.valueOf` for a value whose static type does not say how to write
 * it: an integral number prints as an int, since the core cannot tell a
 * double that holds 3.0 from the int 3.
 */
export const valueOf = (value: YuValue, ctx: RuntimeContext): ExecutionCommand =>
  isRuntimeObject(value) ? ctx.objRuntime.dispatch(value, "toString", []) : text(scalarText(value));

/** A value that writes as its own `value`: a string, a char or a boolean. */
const isPlainText = (value: YuValue): value is YuString | YuChar | YuBoolean =>
  value instanceof YuString || value instanceof YuChar || value instanceof YuBoolean;

const scalarText = (value: YuValue): string => {
  if (value instanceof YuNumber) {
    // An integral type writes its exact digits; a `double` or `float` writes as Java does (`2.0`).
    return value.domain.integral ? String(value.raw) : realText(value);
  }
  if (isPlainText(value)) {
    return String(value.value);
  }
  return otherText(value);
};

/** A `double` or a `float` as Java writes it. */
export const realText = (value: YuNumber): string => (value.domain.name === "float" ? formatFloat(value.value) : formatDouble(value.value));

const otherText = (value: YuValue): string => {
  if (value instanceof YuArray) {
    return arrayText(value);
  }
  return value.isNil ? "null" : String(value.toJSON());
};
