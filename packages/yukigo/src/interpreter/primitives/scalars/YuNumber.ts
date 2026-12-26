import {
  ExecutionCommand,
  StepCommand,
} from "../../components/kernel/commands.js";
import type { BitwiseOperator, NumericDomain, Raw } from "../../components/values/domains.js";
import { DEFAULT_TYPES, NumericTypes } from "../../components/values/numericTypes.js";
import { DivisionByZero, UnsupportedOperation } from "../../errors.js";
import { boolean, raise } from "../../utils.js";
import {
  Comparable,
  Numeric,
  Summable,
  YuComparable,
  YuNumeric,
  YuSummable,
} from "../capabilities.js";
import { YuValue } from "../YuValue.js";

/** Whether `a / b` stays an integer: an integral domain with `exactDivision`, and no remainder. */
const exactly = (d: NumericDomain, a: Raw, b: Raw): boolean =>
  d.integral && d.types.exactDivision && d.compare(b, 0) !== 0 && d.compare(d.remainder(a, b), 0) === 0;

/** Two numbers read in their common domain: the domain and both raw values in it. */
type Operands = [NumericDomain, Raw, Raw];

/**
 * A number: a raw value plus its numeric domain, which stores and computes it. 
 * Without a domain, the default `Number` type, a double.
 */
export class YuNumber extends YuValue implements Summable, Numeric, Comparable {
  public readonly kind = "Number";
  public readonly raw: Raw;

  constructor(
    raw: Raw,
    public readonly domain: NumericDomain = DEFAULT_TYPES.integer,
  ) {
    super();
    this.raw = domain.normalize(raw);
  }

  /** The value as a double: exact within 2^53. */
  get value(): number {
    return Number(this.raw);
  }

  /** The name of the number's type. */
  public override getType(): string {
    return this.domain.name;
  }

  get asSummable(): YuSummable {
    return this;
  }
  get asNumeric(): YuNumeric {
    return this;
  }
  get asComparable(): YuComparable {
    return this;
  }

  /** Both numbers in the domain they promote to. */
  private operands(other: YuNumber): Operands {
    const mine = NumericTypes.resolve(this.domain, this.raw, other.domain);
    const theirs = NumericTypes.resolve(other.domain, other.raw, this.domain);
    const common = mine.types.common(mine, theirs);
    const from = (n: YuNumber): Raw => (common.integral || typeof n.raw === "number" ? n.raw : Number(n.raw));
    return [common, common.normalize(from(this)), common.normalize(from(other))];
  }

  /** A binary operation on two numbers, in their common domain; any other operand is unsupported. */
  private binary(other: YuValue, name: string, run: (...operands: Operands) => YuNumber): ExecutionCommand {
    if (!(other instanceof YuNumber)) {
      return raise(new UnsupportedOperation(other, name));
    }
    return new StepCommand(run(...this.operands(other)));
  }

  /** An integer division: by zero, in an integral domain, a `DivisionByZero` error. */
  private division(other: YuValue, name: string, run: (...operands: Operands) => Raw): ExecutionCommand {
    if (!(other instanceof YuNumber)) {
      return raise(new UnsupportedOperation(other, name));
    }
    const [d, a, b] = this.operands(other);
    if (d.integral && d.compare(b, 0) === 0) {
      return raise(new DivisionByZero(name));
    }
    return new StepCommand(new YuNumber(run(d, a, b), d));
  }

  /** A real result of an integral domain goes to the language's real type. */
  private inReals(value: number): YuNumber {
    return new YuNumber(value, this.domain.integral ? this.domain.types.real : this.domain);
  }

  /** A real rounded in its own type, or into the integer literal type under `roundToInteger`. */
  private rounding(round: (n: number) => number): ExecutionCommand {
    if (this.domain.integral) {
      return new StepCommand(this);
    }
    const { types } = this.domain;
    return new StepCommand(new YuNumber(round(this.value), types.roundToInteger ? types.integer : this.domain));
  }

  public round(): ExecutionCommand {
    return this.rounding(Math.round);
  }
  public ceil(): ExecutionCommand {
    return this.rounding(Math.ceil);
  }
  public floor(): ExecutionCommand {
    return this.rounding(Math.floor);
  }
  public abs(): ExecutionCommand {
    return new StepCommand(new YuNumber(this.domain.abs(this.raw), this.domain));
  }
  public negation(): ExecutionCommand {
    return new StepCommand(new YuNumber(this.domain.negate(this.raw), this.domain));
  }
  public sqrt(): ExecutionCommand {
    return new StepCommand(this.inReals(Math.sqrt(this.value)));
  }

  public plus(other: YuValue): ExecutionCommand {
    return this.binary(other, "plus", (d, a, b) => new YuNumber(d.plus(a, b), d));
  }
  public minus(other: YuValue): ExecutionCommand {
    return this.binary(other, "minus", (d, a, b) => new YuNumber(d.minus(a, b), d));
  }
  public multiply(other: YuValue): ExecutionCommand {
    return this.binary(other, "multiply", (d, a, b) => new YuNumber(d.multiply(a, b), d));
  }
  /** Real division: two integers divide into the language's real type, or into an integer under `exactDivision`. */
  public divide(other: YuValue): ExecutionCommand {
    return this.binary(other, "divide", (d, a, b) =>
      exactly(d, a, b) ? new YuNumber(d.quotient(a, b), d) : new YuNumber(Number(a) / Number(b), d.integral ? d.types.real : d),
    );
  }
  public quotient(other: YuValue): ExecutionCommand {
    return this.division(other, "Quotient", (d, a, b) => d.quotient(a, b));
  }
  /** The remainder with the sign of the dividend. */
  public remainder(other: YuValue): ExecutionCommand {
    return this.division(other, "Remainder", (d, a, b) => d.remainder(a, b));
  }
  public floorDivide(other: YuValue): ExecutionCommand {
    return this.division(other, "FloorDivide", (d, a, b) => d.floorDivide(a, b));
  }
  /** The modulo with the sign of the divisor. */
  public modulo(other: YuValue): ExecutionCommand {
    return this.division(other, "Modulo", (d, a, b) => d.modulo(a, b));
  }
  /** A bitwise operator in the operands' common domain, at its width. */
  public bitwise(op: BitwiseOperator, other: YuValue): ExecutionCommand {
    return this.binary(other, op, (d, a, b) => new YuNumber(d.bitwise(op, a, b), d));
  }
  public bitNot(): ExecutionCommand {
    return new StepCommand(new YuNumber(this.domain.bitNot(this.raw), this.domain));
  }
  /** An integral power stays exact; a negative exponent of an integer gives a real. */
  public power(other: YuValue): ExecutionCommand {
    return this.binary(other, "power", (d, a, b) =>
      d.integral && b < 0
        ? new YuNumber(Number(a) ** Number(b), d.types.real)
        : new YuNumber(d.power(a, b), d),
    );
  }
  public min(other: YuValue): ExecutionCommand {
    return this.binary(other, "min", (d, a, b) => new YuNumber(d.compare(a, b) <= 0 ? a : b, d));
  }
  public max(other: YuValue): ExecutionCommand {
    return this.binary(other, "max", (d, a, b) => new YuNumber(d.compare(a, b) >= 0 ? a : b, d));
  }

  /** Equal by value, across numeric types; never equal to another kind. */
  public equals(other: YuValue): ExecutionCommand {
    if (!(other instanceof YuNumber)) {
      return boolean(false);
    }
    const [d, a, b] = this.operands(other);
    return boolean(d.compare(a, b) === 0);
  }

  /** The same number: the same type and value (Prolog's `1 == 1.0` is false). */
  public override isSame(other: YuValue): ExecutionCommand {
    if (!(other instanceof YuNumber)) {
      return boolean(false);
    }
    const mine = NumericTypes.resolve(this.domain, this.raw, other.domain);
    const theirs = NumericTypes.resolve(other.domain, other.raw, this.domain);
    return mine === theirs ? this.equals(other) : boolean(false);
  }

  public compare(other: YuValue): ExecutionCommand {
    if (!(other instanceof YuNumber)) {
      return raise(new UnsupportedOperation(other, "compare"));
    }
    const [d, a, b] = this.operands(other);
    return new StepCommand(new YuNumber(d.compare(a, b)));
  }

  public realize(): ExecutionCommand {
    return new StepCommand(this);
  }

  public toString(): string {
    return this.domain.display(this.raw);
  }
  /** A double, or the digits of an integer past 2^53. */
  public toJSON(): number | string {
    return typeof this.raw === "bigint" ? this.raw.toString() : this.raw;
  }
}
