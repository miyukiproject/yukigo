import { YuValue } from "../YuValue.js";
import { YuChar } from "../scalars/YuChar.js";
import {
  ExecutionCommand,
  StepCommand,
} from "../../components/kernel/commands.js";
import { YuNil } from "../scalars/YuNil.js";
import { YuArray } from "./YuArray.js";
import { UnsupportedOperation } from "../../errors.js";
import {
  Comparable,
  Sequence,
  Summable,
  YuComparable,
  YuSequence,
  YuSummable,
} from "../capabilities.js";
import { LazyStepResult } from "../index.js";
import { boolean, number, raise, compareText } from "../../utils.js";

export class YuString
  extends YuValue
  implements Sequence, Summable, Comparable
{
  public readonly kind = "String";
  constructor(
    public readonly value: string,
    public readonly index: number = 0,
  ) {
    super();
  }

  get asSequence(): YuSequence {
    return this;
  }
  get asSummable(): YuSummable {
    return this;
  }
  get asComparable(): YuComparable {
    return this;
  }

  public *[Symbol.iterator](): Iterator<YuChar> {
    for (let i = this.index; i < this.value.length; i++) {
      yield new YuChar(this.value[i]);
    }
  }

  public step(): ExecutionCommand {
    if (this.index >= this.value.length) {
      return new StepCommand(YuNil.getInstance());
    }
    const char = new YuChar(this.value[this.index]);
    const tail = new YuString(this.value, this.index + 1);
    return new StepCommand(new LazyStepResult(char, tail));
  }

  public size(): ExecutionCommand {
    return number(this.value.length)
  }


  public plus(other: YuValue): ExecutionCommand {
    if (!(other instanceof YuString)) return raise(new UnsupportedOperation(other, "plus"));
    return new StepCommand(new YuString(this.toJSON() + other.toJSON()));
  }



  public split(): ExecutionCommand {
    const items = this.toJSON()
      .split("")
      .map((char) => new YuChar(char));
    return new StepCommand(new YuArray(items));
  }

  public concat(other: YuValue): ExecutionCommand {
    const seq = other.asSequence
    if (!seq) return raise(new UnsupportedOperation(other, "concat"));
    return seq.concatWithString(this)
  }

  public concatWithString(str: YuString): ExecutionCommand {
    return new StepCommand(new YuString(str.toJSON() + this.toJSON()));
  }
  public concatWithArray(arr: YuArray): ExecutionCommand {
    return new StepCommand(new YuString(arr.toString()));
  }

  public realize(): ExecutionCommand {
    return this.split();
  }

  public equals(other: YuValue): ExecutionCommand {
    return boolean(other instanceof YuString && other.toJSON() === this.toJSON());
  }

  public contains(other: YuValue): ExecutionCommand {
    if (other instanceof YuString) {
      return boolean(this.value.includes(other.value));
    }
    return raise(new UnsupportedOperation(other, "contains"));
  }


  /** Strings order by UTF-16 code unit, and only against strings. */
  public compare(other: YuValue): ExecutionCommand {
    if (!(other instanceof YuString)) return raise(new UnsupportedOperation(other, "compare"));
    return number(compareText(this.toJSON(), other.toJSON()));
  }


  public toJSON(): string {
    return this.index === 0 ? this.value : this.value.slice(this.index);
  }

  public toString(): string {
    return this.toJSON();
  }
}
