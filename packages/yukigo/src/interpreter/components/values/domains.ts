/**
 * Numeric domains: how the numbers of one type are stored
 * and computed. A `YuNumber` is a raw value plus its domain, and every
 * operation runs inside one domain. The core makes domains only with the four
 * factories below.
 */
import type { NumericTypes } from "./numericTypes.js";

/** A number as a domain stores it: a double, or a bigint for an integer past 2^53. */
export type Raw = number | bigint;

/** How the numbers of one type are stored and computed. Exported without a stability promise. */
export interface NumericDomain {
  /** The type's name, as the language declares it (`int`, `Integer`, `Number`). */
  readonly name: string;
  readonly integral: boolean;
  /** A bounded type's least and greatest values; unset for unbounded and real types. */
  readonly bounds?: readonly [Raw, Raw];
  /** How wide the type is, for promotion when the language gives no order: the wider one wins. */
  readonly rank: number;
  /** The language's numeric types, this one among them. */
  readonly types: NumericTypes;
  /** `raw` as this domain stores it: wrapped to its width, rounded, or a bigint only past 2^53. */
  normalize(raw: Raw): Raw;
  plus(a: Raw, b: Raw): Raw;
  minus(a: Raw, b: Raw): Raw;
  multiply(a: Raw, b: Raw): Raw;
  /** `a` to the power `b`, for a `b` this domain can raise to (an integral one needs `b >= 0`). */
  power(a: Raw, b: Raw): Raw;
  /** Division rounded toward zero; for reals, the truncated real quotient. */
  quotient(a: Raw, b: Raw): Raw;
  /** The remainder with the sign of the dividend, as JS's `%`. */
  remainder(a: Raw, b: Raw): Raw;
  /** Division rounded toward negative infinity. */
  floorDivide(a: Raw, b: Raw): Raw;
  /** The modulo with the sign of the divisor. */
  modulo(a: Raw, b: Raw): Raw;
  /** A bitwise operator at this domain's width (reals: on 32 bits, as JS). */
  bitwise(op: BitwiseOperator, a: Raw, b: Raw): Raw;
  bitNot(a: Raw): Raw;
  /** Negative, zero or positive. */
  compare(a: Raw, b: Raw): number;
  negate(a: Raw): Raw;
  abs(a: Raw): Raw;
  display(raw: Raw): string;
}

/** The binary bitwise operators, as `BitwiseBinaryOperation` names them. */
export type BitwiseOperator =
  | "BitwiseAnd"
  | "BitwiseOr"
  | "BitwiseXor"
  | "BitwiseLeftShift"
  | "BitwiseRightShift"
  | "BitwiseUnsignedRightShift";

const SMALL_BITS: Record<BitwiseOperator, (a: number, b: number) => number> = {
  BitwiseAnd: (a, b) => a & b,
  BitwiseOr: (a, b) => a | b,
  BitwiseXor: (a, b) => a ^ b,
  BitwiseLeftShift: (a, b) => a << b,
  BitwiseRightShift: (a, b) => a >> b,
  BitwiseUnsignedRightShift: (a, b) => a >>> b,
};

/** On bigints there is no width: an unsigned shift of an unbounded integer is the arithmetic one. */
const BIG_BITS: Record<BitwiseOperator, (a: bigint, b: bigint) => bigint> = {
  BitwiseAnd: (a, b) => a & b,
  BitwiseOr: (a, b) => a | b,
  BitwiseXor: (a, b) => a ^ b,
  BitwiseLeftShift: (a, b) => a << b,
  BitwiseRightShift: (a, b) => a >> b,
  BitwiseUnsignedRightShift: (a, b) => a >> b,
};

const isShift = (op: BitwiseOperator): boolean => op.endsWith("Shift");

/** A domain waiting for its name and its language: what a factory makes and `values.numbers.types` holds. */
export type NumericDomainSpec = (name: string, types: NumericTypes) => NumericDomain;

const MAX_SAFE = BigInt(Number.MAX_SAFE_INTEGER);
const MIN_SAFE = BigInt(Number.MIN_SAFE_INTEGER);

const toBig = (raw: Raw): bigint => (typeof raw === "bigint" ? raw : BigInt(Math.trunc(raw)));

/** A bigint as a number when it fits exactly. */
const shrink = (big: bigint): Raw => (big >= MIN_SAFE && big <= MAX_SAFE ? Number(big) : big);

/** An exact integer operation: on numbers while the result is exact, on bigints past that. */
const exact =
  (onNumbers: (a: number, b: number) => number, onBigints: (a: bigint, b: bigint) => bigint) =>
  (a: Raw, b: Raw): Raw => {
    if (typeof a === "number" && typeof b === "number") {
      const result = onNumbers(a, b);
      if (Number.isSafeInteger(result) || !Number.isFinite(result)) {
        return result;
      }
    }
    return shrink(onBigints(toBig(a), toBig(b)));
  };

const integralRemainder = (a: Raw, b: Raw): Raw =>
  typeof a === "number" && typeof b === "number" ? a % b : toBig(b) === 0n ? Number.NaN : shrink(toBig(a) % toBig(b));

const integralCompare = (a: Raw, b: Raw): number => (a < b ? -1 : a > b ? 1 : 0);

/** Truncated division: a double division is exact for safe integers, so only bigints need their own. */
const integralQuotient = (a: Raw, b: Raw): Raw =>
  typeof a === "number" && typeof b === "number" ? Math.trunc(a / b) : shrink(toBig(a) / toBig(b));

const signOf = (raw: Raw): number => (raw > 0 ? 1 : raw < 0 ? -1 : 0);

/** Floored division: the quotient, one less when there is a remainder and the signs differ. */
const integralFloorDivide = (a: Raw, b: Raw): Raw => {
  const q = integralQuotient(a, b);
  const inexact = signOf(integralRemainder(a, b)) !== 0 && signOf(a) !== signOf(b);
  return inexact ? exact((x, y) => x - y, (x, y) => x - y)(q, 1) : q;
};

/** The remainder moved to the divisor's sign. */
const integralModulo = (a: Raw, b: Raw): Raw => {
  const r = integralRemainder(a, b);
  return signOf(r) !== 0 && signOf(r) !== signOf(b) ? exact((x, y) => x + y, (x, y) => x + y)(r, b) : r;
};

/** How an integral domain makes a raw value fit its type. */
type Wrap = (raw: Raw) => Raw;

/** How an integral domain applies a bitwise operator before wrapping the result. */
type IntegralBits = (op: BitwiseOperator, a: Raw, b: Raw) => Raw;

/** Unbounded integers: every bitwise operator on bigints, exact. */
const unboundedBits: IntegralBits = (op, a, b) => shrink(BIG_BITS[op](toBig(a), toBig(b)));

/** The left operand of an unsigned shift narrower than 32 bits, read as unsigned at its width. */
const unsignedAt = (op: BitwiseOperator, a: number, bits: number): number =>
  op === "BitwiseUnsignedRightShift" && bits < 32 ? a & ((1 << bits) - 1) : a;

/** A 64-bit operation through bigints: an unsigned shift reads its left operand unsigned. */
const wideBits = (op: BitwiseOperator, a: Raw, b: bigint, bits: number): Raw => {
  const left = op === "BitwiseUnsignedRightShift" ? BigInt.asUintN(bits, toBig(a)) : toBig(a);
  return shrink(BIG_BITS[op](left, b));
};

/** `bits`-wide integers: shift counts masked to the width (5 or 6 bits, as Java), unsigned shifts at the width. */
const boundedBits =
  (bits: number): IntegralBits =>
  (op, a, b) => {
    const right = isShift(op) ? Number(b) & (bits <= 32 ? 31 : 63) : b;
    return bits <= 32 && typeof a === "number"
      ? SMALL_BITS[op](unsignedAt(op, a, bits), Number(right))
      : wideBits(op, a, toBig(right), bits);
  };

const integral = (
  name: string,
  types: NumericTypes,
  rank: number,
  { wrap, bits, bounds }: { wrap: Wrap; bits: IntegralBits; bounds?: readonly [Raw, Raw] },
): NumericDomain => ({
  name,
  types,
  rank,
  integral: true,
  bounds,
  normalize: (raw) => wrap(typeof raw === "number" && !Number.isInteger(raw) && Number.isFinite(raw) ? Math.trunc(raw) : raw),
  plus: (a, b) => wrap(exact((x, y) => x + y, (x, y) => x + y)(a, b)),
  minus: (a, b) => wrap(exact((x, y) => x - y, (x, y) => x - y)(a, b)),
  multiply: (a, b) => wrap(exact((x, y) => x * y, (x, y) => x * y)(a, b)),
  power: (a, b) => wrap(exact((x, y) => x ** y, (x, y) => x ** y)(a, b)),
  quotient: (a, b) => wrap(integralQuotient(a, b)),
  remainder: (a, b) => wrap(integralRemainder(a, b)),
  floorDivide: (a, b) => wrap(integralFloorDivide(a, b)),
  modulo: (a, b) => wrap(integralModulo(a, b)),
  bitwise: (op, a, b) => wrap(bits(op, a, b)),
  bitNot: (a) => wrap(typeof a === "bigint" ? ~a : -a - 1),
  compare: integralCompare,
  negate: (a) => wrap(typeof a === "bigint" ? shrink(-a) : -a),
  abs: (a) => wrap(typeof a === "bigint" ? shrink(a < 0n ? -a : a) : Math.abs(a)),
  display: (raw) => String(raw),
});

/** Integers with no bounds: a number within 2^53, a bigint past that. */
export const unbounded =
  (): NumericDomainSpec =>
  (name, types) =>
    integral(name, types, 200, { wrap: (raw) => (typeof raw === "bigint" ? shrink(raw) : raw), bits: unboundedBits });

/** A safe integer wrapped to `bits` with 32-bit operations, which are exact for them. */
const wrapSmall = (n: number, bits: number, unsigned: boolean): number => {
  if (bits === 32) {
    return unsigned ? n >>> 0 : n | 0;
  }
  const shift = 32 - bits;
  return unsigned ? n & ((1 << bits) - 1) : (n << shift) >> shift;
};

/** Any integer wrapped to `bits`, through a bigint. */
const wrapBig = (raw: Raw, bits: number, unsigned: boolean): Raw =>
  shrink(unsigned ? BigInt.asUintN(bits, toBig(raw)) : BigInt.asIntN(bits, toBig(raw)));

/** Whether 32-bit operations wrap `raw` exactly: a safe integer, for a type of up to 32 bits. */
const fitsSmall = (raw: Raw, bits: number): raw is number => typeof raw === "number" && Number.isSafeInteger(raw) && bits <= 32;

const wrap = (raw: Raw, bits: number, unsigned: boolean): Raw => {
  if (typeof raw === "number" && !Number.isFinite(raw)) {
    return raw;
  }
  return fitsSmall(raw, bits) ? wrapSmall(raw, bits, unsigned) : wrapBig(raw, bits, unsigned);
};

/** Integers of `bits` bits (8, 16, 32 or 64) that wrap in two's complement, as Java's and C++'s. */
export const bounded =
  (bits: number, { unsigned = false }: { unsigned?: boolean } = {}): NumericDomainSpec =>
  (name, types) =>
    integral(name, types, 100 + bits + (unsigned ? 0.5 : 0), {
      wrap: (raw) => wrap(raw, bits, unsigned),
      bits: boundedBits(bits),
      bounds: boundsOf(bits, unsigned),
    });

/** The least and greatest values of `bits` bits. */
function boundsOf(bits: number, unsigned: boolean): readonly [Raw, Raw] {
  const size = 1n << BigInt(bits);
  return unsigned ? [0, shrink(size - 1n)] : [shrink(-(size >> 1n)), shrink((size >> 1n) - 1n)];
}

/** JS's `%` moved to the divisor's sign. */
const realModulo = (a: number, b: number): number => {
  const r = a % b;
  return r !== 0 && r < 0 !== b < 0 ? r + b : r;
};

/** The operations every real domain shares; `round` makes the result fit the type. */
const realDomain = (name: string, types: NumericTypes, rank: number, round: (n: number) => number): NumericDomain => ({
  name,
  types,
  rank,
  integral: false,
  normalize: (raw) => round(Number(raw)),
  plus: (a, b) => round(Number(a) + Number(b)),
  minus: (a, b) => round(Number(a) - Number(b)),
  multiply: (a, b) => round(Number(a) * Number(b)),
  power: (a, b) => round(Number(a) ** Number(b)),
  quotient: (a, b) => round(Math.trunc(Number(a) / Number(b))),
  remainder: (a, b) => round(Number(a) % Number(b)),
  floorDivide: (a, b) => round(Math.floor(Number(a) / Number(b))),
  modulo: (a, b) => round(realModulo(Number(a), Number(b))),
  bitwise: (op, a, b) => round(SMALL_BITS[op](Number(a), Number(b))),
  bitNot: (a) => round(~Number(a)),
  compare: (a, b) => Number(a) - Number(b),
  negate: (a) => round(-Number(a)),
  abs: (a) => round(Math.abs(Number(a))),
  display: (raw) => realText(raw, types.showRealPoint),
});

/** A real's text: `3.0` for an integral value under `showRealPoint`, as JS writes it otherwise. */
const realText = (raw: Raw, point: boolean): string => {
  const text = String(raw);
  return point && /^-?\d+$/.test(text) ? `${text}.0` : text;
};

/** Doubles, or floats rounded with `Math.fround` (`single`). */
export const real =
  ({ single = false }: { single?: boolean } = {}): NumericDomainSpec =>
  (name, types) =>
    realDomain(name, types, single ? 300 : 400, single ? Math.fround : (n) => n);

/** Doubles rounded to `places` decimals after each operation and on literals (Wollok's numbers). */
export const decimal =
  (places: number): NumericDomainSpec =>
  (name, types) =>
    realDomain(name, types, 350, (n) => (Number.isInteger(n) || !Number.isFinite(n) ? n : Number(n.toFixed(places))));
