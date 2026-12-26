import {
  ExecutionCommand,
  StepCommand,
} from "../../components/kernel/commands.js";
import { UnsupportedOperation } from "../../errors.js";
import { boolean, compareText, raise } from "../../utils.js";
import { Comparable, YuComparable } from "../capabilities.js";
import { YuValue } from "../YuValue.js";
import { YuNumber } from "./YuNumber.js";

export class YuChar extends YuValue implements Comparable {
  public readonly kind = "Char";
  constructor(public readonly value: string) {
    super();
    if (value.length !== 1)
      throw new Error("YuChar must be a single character");
  }

  get asComparable(): YuComparable {
    return this;
  }

  /** A char equals only the same char: never a one-character string (C4). */
  public equals(other: YuValue): ExecutionCommand {
    return boolean(other instanceof YuChar && other.value === this.value);
  }


  /** Chars order by code unit, and only against chars. */
  public compare(other: YuValue): ExecutionCommand {
    if (!(other instanceof YuChar)) return raise(new UnsupportedOperation(other, "compare"));
    return new StepCommand(new YuNumber(compareText(this.value, other.value)));
  }



  public toString(): string {
    return this.value;
  }
  public toJSON(): string {
    return this.value;
  }
}
