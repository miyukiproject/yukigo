/**
 * Number conversions and the `java.lang` number methods. Numbers carry their
 * Java type, so `int` and `long` arithmetic is the core's;
 * what is left here converts between types as casts do.
 */
import { type ExecutionCommand, type NativeExtension, YuNil, YuNumber } from "yukigo";
import { formatDouble, valueOf } from "./format.js";
import { char, doubles, type Natives, number, numberOf, numeric, step, text, textOf, truth, typedNumber, javaThrow } from "./support.js";

/** `(int) d`: truncates, NaN is 0, and out-of-range values saturate. */
const toInt = (limit: number) => (d: number): number => {
  if (Number.isNaN(d)) {
    return 0;
  }
  return Math.max(-limit - 1, Math.min(limit, Math.trunc(d)));
};

/** `/` of operands of unknown static type: integers divide as integers. */
const dynamicDivision: NativeExtension = (_self, [a, b]): ExecutionCommand => {
  if (!(a instanceof YuNumber) || !(b instanceof YuNumber)) {
    return number(Number.NaN);
  }
  return a.domain.integral && b.domain.integral ? a.quotient(b) : a.divide(b);
};

/** A number converted to the type named by the second argument, as a cast does. */
const convert: NativeExtension = (_self, [n, type], ctx) =>
  typedNumber(ctx, n instanceof YuNumber ? n.raw : 0, textOf(type));

const booleanOf = (value: unknown): boolean => (value as { value?: unknown }).value === true;

export const numberIntrinsics: Natives = {
  "#num": convert,
  "#div": dynamicDivision,
  "#d2i": (_self, [d], ctx) => typedNumber(ctx, toInt(2147483647)(numberOf(d)), "int"),
  "#d2l": (_self, [d], ctx) => typedNumber(ctx, toInt(Number.MAX_SAFE_INTEGER)(numberOf(d)), "long"),
  "#i2c": (_self, [n]) => char(String.fromCharCode(numberOf(n) & 0xffff)),
  "#c2i": (_self, [c]) => number(textOf(c).charCodeAt(0)),
  "#not": (_self, [a]) => truth(!booleanOf(a)),
  "#str": (_self, args, ctx) => valueOf(args.at(0) ?? YuNil.getInstance(), ctx),
  "#dstr": (_self, [value]) => text(formatDouble(numberOf(value))),
  "#concat": (_self, [a, b]) => text(textOf(a) + textOf(b)),
};

const parseInteger = (radix: number, type = "int"): NativeExtension => (_self, [s], ctx) => {
  const source = textOf(s);
  return /^[+-]?\d+$/.test(source)
    ? typedNumber(ctx, Number.parseInt(source, radix), type)
    : javaThrow(ctx, "NumberFormatException", `For input string: "${source}"`);
};

const parseDecimal: NativeExtension = (_self, [s], ctx) => {
  const value = Number(textOf(s).trim());
  return Number.isNaN(value) ? javaThrow(ctx, "NumberFormatException", `For input string: "${textOf(s)}"`) : typedNumber(ctx, value, "double");
};

/** Java's `Math.round`: halves round up, towards positive infinity. */
const round = (d: number): number => Math.floor(d + 0.5);

export const mathNatives: Natives = {
  "Math.abs/1": doubles(Math.abs),
  "Math.max/2": doubles(Math.max),
  "Math.min/2": doubles(Math.min),
  "Math.pow/2": doubles(Math.pow),
  "Math.sqrt/1": doubles(Math.sqrt),
  "Math.cbrt/1": doubles(Math.cbrt),
  "Math.floor/1": doubles(Math.floor),
  "Math.ceil/1": doubles(Math.ceil),
  "Math.round/1": (_self, [d], ctx) => typedNumber(ctx, round(numberOf(d)), "long"),
  "Math.random/0": doubles(Math.random),
  "Math.hypot/2": doubles(Math.hypot),
  "Math.signum/1": doubles(Math.sign),
  "Math.floorDiv/2": numeric((a, b) => Math.floor(a / b)),
  "Math.floorMod/2": numeric((a, b) => ((a % b) + b) % b),
  "Integer.parseInt/1": parseInteger(10),
  "Integer.valueOf/1": (_self, [n]) => step(n),
  "Integer.toString/1": (_self, [n]) => text(String(numberOf(n))),
  "Integer.toBinaryString/1": (_self, [n]) => text((numberOf(n) >>> 0).toString(2)),
  "Integer.toHexString/1": (_self, [n]) => text((numberOf(n) >>> 0).toString(16)),
  "Integer.compare/2": numeric((a, b) => Math.sign(a - b)),
  "Integer.sum/2": (_self, [a, b], ctx) => typedNumber(ctx, numberOf(a) + numberOf(b), "int"),
  "Long.parseLong/1": parseInteger(10, "long"),
  "Double.parseDouble/1": parseDecimal,
  "Double.valueOf/1": (_self, [n], ctx) => typedNumber(ctx, numberOf(n), "double"),
  "Double.toString/1": (_self, [n]) => text(formatDouble(numberOf(n))),
  "Double.compare/2": numeric((a, b) => Math.sign(a - b)),
  "Double.isNaN/1": (_self, [n]) => truth(Number.isNaN(numberOf(n))),
};
