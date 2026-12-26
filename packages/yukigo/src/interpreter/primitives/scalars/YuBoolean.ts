import {
  ExecutionCommand,
  StepCommand,
} from "../../components/kernel/commands.js";
import { UnsupportedOperation } from "../../errors.js";
import { boolean, raise } from "../../utils.js";
import { Comparable, Logic, YuComparable, YuLogic } from "../capabilities.js";
import { YuValue } from "../YuValue.js";
import { YuNumber } from "./YuNumber.js";

export class YuBoolean extends YuValue implements Logic, Comparable {
  public readonly kind = "Boolean";
  constructor(public readonly value: boolean) {
    super();
  }

  get asLogic(): YuLogic {
    return this;
  }
  get asComparable(): YuComparable {
    return this;
  }

  public not(): ExecutionCommand {
    return boolean(!this.value);
  }

  public equals(other: YuValue): ExecutionCommand {
    return boolean(other instanceof YuBoolean && other.value === this.value);
  }


  public compare(other: YuValue): ExecutionCommand {
    if (!(other instanceof YuBoolean)) return raise(new UnsupportedOperation(other, "compare"));
    return new StepCommand(new YuNumber(Number(this.value) - Number(other.value)));
  }


  public toString(): string {
    return this.value.toString();
  }
  public toJSON(): boolean {
    return this.value;
  }
}
