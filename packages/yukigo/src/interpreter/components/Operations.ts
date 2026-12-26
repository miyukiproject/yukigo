import { InterpreterError } from "../errors.js";
import {
  YuNumeric,
  YuComparable,
  YuLogic,
  YuSequence,
} from "../primitives/capabilities.js";
import { YuValue, YuArray, YuBoolean, YuString } from "../primitives/index.js";
import { compareResult, not, number } from "../utils.js";
import {
  ExecutionCommand,
  RaiseCommand,
  StepCommand,
} from "./kernel/commands.js";

export type UnaryOp<T extends YuValue> = (x: T) => ExecutionCommand;
export type BinaryOp<T1 extends YuValue, T2 = T1> = (
  x: T1,
  y: T2,
) => ExecutionCommand;
export type BinaryTable<T1 extends YuValue, T2 = T1> = Record<
  string,
  BinaryOp<T1, T2>
>;
export type UnaryTable<T extends YuValue> = Record<string, UnaryOp<T>>;

export const ArithmeticBinaryTable: BinaryTable<YuNumeric> = {
  Plus: (a, b) => a.plus(b),
  Minus: (a, b) => a.minus(b),
  Multiply: (a, b) => a.multiply(b),
  Divide: (a, b) => a.divide(b),
  Quotient: (a, b) => a.quotient(b),
  Remainder: (a, b) => a.remainder(b),
  FloorDivide: (a, b) => a.floorDivide(b),
  Modulo: (a, b) => a.modulo(b),
  Power: (a, b) => a.power(b),
  Min: (a, b) => a.min(b),
  Max: (a, b) => a.max(b),
};

export const ComparisonOperationTable: BinaryTable<YuComparable> = {
  Equal: (a, b) => a.equals(b),
  NotEqual: (a, b) => not(a.equals(b)),
  Same: (a, b) => a.isSame(b),
  NotSame: (a, b) => not(a.isSame(b)),
  GreaterOrEqualThan: (a, b) => compareResult(a.compare(b), (res) => res >= 0),
  GreaterThan: (a, b) => compareResult(a.compare(b), (res) => res > 0),
  LessOrEqualThan: (a, b) => compareResult(a.compare(b), (res) => res <= 0),
  LessThan: (a, b) => compareResult(a.compare(b), (res) => res < 0),
};

export const LogicalBinaryTable: BinaryTable<YuLogic, () => ExecutionCommand> =
  {
    And: (left, rightThunk) =>
      left.value ? rightThunk() : new StepCommand(left),
    Or: (left, rightThunk) =>
      left.value ? new StepCommand(left) : rightThunk(),
  };

const BOOLEAN_BITS: Readonly<Record<string, (a: boolean, b: boolean) => boolean>> = {
  BitwiseAnd: (a, b) => a && b,
  BitwiseOr: (a, b) => a || b,
  BitwiseXor: (a, b) => a !== b,
};

/**
 * `&`, `|` and `^` on two booleans: a boolean, with both sides already
 * evaluated (Java's and C++'s non-short-circuit operators, J8). Undefined for
 * any other operands.
 */
export const booleanBits = (operator: string, left: YuValue, right: YuValue): ExecutionCommand | undefined => {
  const apply = BOOLEAN_BITS[operator] as ((a: boolean, b: boolean) => boolean) | undefined;
  return apply !== undefined && left instanceof YuBoolean && right instanceof YuBoolean
    ? new StepCommand(new YuBoolean(apply(left.value, right.value)))
    : undefined;
};

/** Each bitwise operator in the operands' common domain, at its width. */
export const BitwiseBinaryTable: BinaryTable<YuNumeric> = {
  BitwiseOr: (a, b) => a.bitwise("BitwiseOr", b),
  BitwiseAnd: (a, b) => a.bitwise("BitwiseAnd", b),
  BitwiseLeftShift: (a, b) => a.bitwise("BitwiseLeftShift", b),
  BitwiseRightShift: (a, b) => a.bitwise("BitwiseRightShift", b),
  BitwiseUnsignedRightShift: (a, b) => a.bitwise("BitwiseUnsignedRightShift", b),
  BitwiseXor: (a, b) => a.bitwise("BitwiseXor", b),
};

export const BitwiseUnaryTable: UnaryTable<YuNumeric> = {
  BitwiseNot: (a) => a.bitNot(),
};

export const LogicalUnaryTable: UnaryTable<YuLogic> = {
  Negation: (a) => a.not(),
};

export const ListBinaryTable: BinaryTable<YuSequence> = {
  Concat: (a, b) => a.concat(b),
};

export const ListUnaryTable: UnaryTable<YuSequence> = {
  Size: (a) => a.size(),
  DetectMax: (a) => {
    const items = [...a].map((i) => {
      const n = i.toJSON();
      return n;
    });
    if (items.some((n) => typeof n !== "number"))
      return new RaiseCommand(
        new InterpreterError("DetectMax", "elements must be numbers"),
      ); // TODO: make it work with chars, etc.
    return number(Math.max(...(items as number[])));
  },
  DetectMin: (a) => {
    const items = [...a].map((i) => {
      const n = i.toJSON();
      return n;
    });
    if (items.some((n) => typeof n !== "number"))
      return new RaiseCommand(
        new InterpreterError("DetectMin", "elements must be numbers"),
      ); // TODO: make it work with chars, etc.
    return number(Math.min(...items as number[]));
  },
  Flatten: (a) => {
    if (!(a instanceof YuArray))
      return new RaiseCommand(
        new InterpreterError("[Flat operator]", "Operand must be a YuArray"),
      );
    return new StepCommand(a.flat());
  },
};

export const ArithmeticUnaryTable: UnaryTable<YuNumeric> = {
  Round: (a) => a.round(),
  Absolute: (a) => a.abs(),
  Ceil: (a) => a.ceil(),
  Floor: (a) => a.floor(),
  Negation: (a) => a.negation(),
  Sqrt: (a) => a.sqrt(),
  ToString: (a) => new StepCommand(new YuString(a.toString())),
};
