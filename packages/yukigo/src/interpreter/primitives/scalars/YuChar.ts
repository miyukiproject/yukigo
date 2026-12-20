import {
  ExecutionCommand,
  StepCommand,
} from "../../components/kernel/commands.js";
import { UnsupportedOperation } from "../../errors.js";
import { boolean, compareText, raise } from "../../utils.js";
import {
  Comparable,
  Summable,
  YuComparable,
  YuSummable,
} from "../capabilities.js";
import { YuString } from "../sequences/YuString.js";
import { YuValue } from "../YuValue.js";
import { YuNumber } from "./YuNumber.js";

export class YuChar extends YuValue implements Comparable, Summable {
  public readonly kind = "Char";
  constructor(public readonly value: string) {
    super();
    if (value.length !== 1)
      throw new Error("YuChar must be a single character");
  }

  get asSummable(): YuSummable {
    return this;
  }
  get asComparable(): YuComparable {
    return this;
  }

  /** A char equals only the same char: never a one-character string (C4). */
  public equals(other: YuValue): ExecutionCommand {
    return boolean(other instanceof YuChar && other.value === this.value);
  }

  public equalsWithNumber(): ExecutionCommand {
    return boolean(false);
  }
  public equalsWithBoolean(): ExecutionCommand {
    return boolean(false);
  }
  public equalsWithString(): ExecutionCommand {
    return boolean(false);
  }
  public equalsWithArray(): ExecutionCommand {
    return boolean(false);
  }
  public equalsWithNil(): ExecutionCommand {
    return boolean(false);
  }

  /** Chars order by code unit, and only against chars. */
  public compare(other: YuValue): ExecutionCommand {
    if (!(other instanceof YuChar)) return raise(new UnsupportedOperation(other, "compare"));
    return new StepCommand(new YuNumber(compareText(this.value, other.value)));
  }

  public compareWithNumber(): ExecutionCommand {
    return raise(new UnsupportedOperation(this, "compare"));
  }
  public compareWithBoolean(): ExecutionCommand {
    return raise(new UnsupportedOperation(this, "compare"));
  }
  public compareWithString(): ExecutionCommand {
    return raise(new UnsupportedOperation(this, "compare"));
  }
  public compareWithArray(): ExecutionCommand {
    return raise(new UnsupportedOperation(this, "compare"));
  }
  public compareWithNil(): ExecutionCommand {
    return raise(new UnsupportedOperation(this, "compare"));
  }

  public plus(other: YuValue): ExecutionCommand {
    return new StepCommand(new YuString(this.value + other.toString()));
  }
  public plusWithNumber(left: YuNumber): ExecutionCommand {
    return new StepCommand(new YuString(left.toJSON().toString() + this.value));
  }
  public plusWithString(left: YuString): ExecutionCommand {
    return new StepCommand(new YuString(left.toJSON() + this.value));
  }

  public toString(): string {
    return this.value;
  }
  public toJSON(): string {
    return this.value;
  }
}
