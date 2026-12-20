/**
 * Integer arithmetic and conversions. The core has one double, so `int`
 * operations wrap to 32 bits here, and integer division truncates and throws
 * `ArithmeticException` on zero, as in Java.
 */
import { type NativeExtension, YuNil } from "yukigo";
import { formatDouble, valueOf } from "./format.js";
import { char, javaThrow, type Natives, number, numberOf, numeric, step, text, textOf, truth } from "./support.js";

const i32 = (n: number): number => n | 0;

/** `/` and `%` of integers: truncated, and an exception on a zero divisor. */
const integral = (op: (a: number, b: number) => number, wrap: (n: number) => number): NativeExtension =>
  (_self, [a, b], ctx) =>
    numberOf(b) === 0 ? javaThrow(ctx, "ArithmeticException", "/ by zero") : number(wrap(op(numberOf(a), numberOf(b))));

const quotient = (a: number, b: number): number => Math.trunc(a / b);
const remainder = (a: number, b: number): number => a % b;

/** `(int) d`: truncates, NaN is 0, and out-of-range values saturate. */
const toInt = (limit: number) => (d: number): number => {
  if (Number.isNaN(d)) {
    return 0;
  }
  return Math.max(-limit - 1, Math.min(limit, Math.trunc(d)));
};

/** Division of operands of unknown static type: integral values divide as integers. */
const dynamicDivision = (op: (a: number, b: number) => number): NativeExtension => (self, args, ctx) =>
  args.every((a) => Number.isInteger(numberOf(a))) ? integral(op, (n) => n)(self, args, ctx) : number(op === quotient ? numberOf(args[0]) / numberOf(args[1]) : numberOf(args[0]) % numberOf(args[1]));

const booleanOf = (value: unknown): boolean => (value as { value?: unknown }).value === true;

export const numberIntrinsics: Natives = {
  "#i32": numeric(i32),
  "#imul": numeric((a, b) => Math.imul(a, b)),
  "#idiv": integral(quotient, i32),
  "#irem": integral(remainder, i32),
  "#ldiv": integral(quotient, (n) => n),
  "#lrem": integral(remainder, (n) => n),
  "#div": dynamicDivision(quotient),
  "#rem": dynamicDivision(remainder),
  "#d2i": numeric(toInt(2147483647)),
  "#d2l": numeric(toInt(Number.MAX_SAFE_INTEGER)),
  "#i2s": numeric((n) => (n << 16) >> 16),
  "#i2b": numeric((n) => (n << 24) >> 24),
  "#i2c": (_self, [n]) => char(String.fromCharCode(numberOf(n) & 0xffff)),
  "#c2i": (_self, [c]) => number(textOf(c).charCodeAt(0)),
  "#band": (_self, [a, b]) => truth(booleanOf(a) && booleanOf(b)),
  "#bor": (_self, [a, b]) => truth(booleanOf(a) || booleanOf(b)),
  "#bxor": (_self, [a, b]) => truth(booleanOf(a) !== booleanOf(b)),
  "#not": (_self, [a]) => truth(!booleanOf(a)),
  "#str": (_self, args, ctx) => valueOf(args.at(0) ?? YuNil.getInstance(), ctx),
  "#dstr": (_self, [value]) => text(formatDouble(numberOf(value))),
  "#concat": (_self, [a, b]) => text(textOf(a) + textOf(b)),
};

const parseInteger = (radix: number): NativeExtension => (_self, [s], ctx) => {
  const source = textOf(s);
  return /^[+-]?\d+$/.test(source)
    ? number(Number.parseInt(source, radix))
    : javaThrow(ctx, "NumberFormatException", `For input string: "${source}"`);
};

const parseDecimal: NativeExtension = (_self, [s], ctx) => {
  const value = Number(textOf(s).trim());
  return Number.isNaN(value) ? javaThrow(ctx, "NumberFormatException", `For input string: "${textOf(s)}"`) : number(value);
};

/** Java's `Math.round`: halves round up, towards positive infinity. */
const round = (d: number): number => Math.floor(d + 0.5);

export const mathNatives: Natives = {
  "Math.abs/1": numeric(Math.abs),
  "Math.max/2": numeric(Math.max),
  "Math.min/2": numeric(Math.min),
  "Math.pow/2": numeric(Math.pow),
  "Math.sqrt/1": numeric(Math.sqrt),
  "Math.cbrt/1": numeric(Math.cbrt),
  "Math.floor/1": numeric(Math.floor),
  "Math.ceil/1": numeric(Math.ceil),
  "Math.round/1": numeric(round),
  "Math.random/0": numeric(Math.random),
  "Math.hypot/2": numeric(Math.hypot),
  "Math.signum/1": numeric(Math.sign),
  "Math.floorDiv/2": numeric((a, b) => Math.floor(a / b)),
  "Math.floorMod/2": numeric((a, b) => ((a % b) + b) % b),
  "Integer.parseInt/1": parseInteger(10),
  "Integer.valueOf/1": (_self, [n]) => step(n),
  "Integer.toString/1": (_self, [n]) => text(String(numberOf(n))),
  "Integer.toBinaryString/1": (_self, [n]) => text((numberOf(n) >>> 0).toString(2)),
  "Integer.toHexString/1": (_self, [n]) => text((numberOf(n) >>> 0).toString(16)),
  "Integer.compare/2": numeric((a, b) => Math.sign(a - b)),
  "Integer.sum/2": numeric((a, b) => i32(a + b)),
  "Long.parseLong/1": parseInteger(10),
  "Double.parseDouble/1": parseDecimal,
  "Double.valueOf/1": (_self, [n]) => step(n),
  "Double.toString/1": (_self, [n]) => text(formatDouble(numberOf(n))),
  "Double.compare/2": numeric((a, b) => Math.sign(a - b)),
  "Double.isNaN/1": (_self, [n]) => truth(Number.isNaN(numberOf(n))),
};
