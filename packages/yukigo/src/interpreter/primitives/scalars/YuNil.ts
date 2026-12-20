import {
  ExecutionCommand,
  StepCommand,
} from "../../components/kernel/commands.js";
import { UnsupportedOperation } from "../../errors.js";
import { boolean, raise } from "../../utils.js";
import { Comparable, YuComparable } from "../capabilities.js";
import { YuValue } from "../YuValue.js";
import { YuNumber } from "./YuNumber.js";

export class YuNil extends YuValue implements Comparable {
  public readonly kind = "Nil";
  private static instance: YuNil;
  private constructor() {
    super();
  }
  public static getInstance(): YuNil {
    if (!YuNil.instance) YuNil.instance = new YuNil();
    return YuNil.instance;
  }

  get isNil(): boolean {
    return true;
  }

  get asComparable(): YuComparable {
    return this;
  }

  public equals(other: YuValue): ExecutionCommand {
    return boolean(other.isNil && other instanceof YuNil);
  }


  public compare(other: YuValue): ExecutionCommand {
    if (!(other instanceof YuNil)) return this.unsupportedCompare();
    return new StepCommand(new YuNumber(0));
  }


  private unsupportedCompare(): ExecutionCommand {
    return raise(new UnsupportedOperation(this, "compare"));
  }

  public toString(): string {
    return "nil";
  }
  public toJSON(): null {
    return null;
  }
}
