import { YuValue } from "../YuValue.js";
import {
  BindCommand,
  ExecutionCommand,
  StepCommand,
} from "../../components/kernel/commands.js";
import { YuNil } from "../scalars/YuNil.js";
import { UnsupportedOperation } from "../../errors.js";
import {
  Comparable,
  Sequence,
  YuComparable,
  YuSequence,
} from "../capabilities.js";
import { LazyStepResult } from "../entities/LazyList.js";
import { YuNumber, YuString } from "../index.js";
import { boolean, number, raise } from "../../utils.js";

export class YuArray extends YuValue implements Sequence, Comparable {
  public readonly kind: string = "Array";
  constructor(
    public readonly items: YuValue[],
    public readonly index: number = 0,
  ) {
    super();
  }

  get asSequence(): YuSequence {
    return this;
  }
  get asComparable(): YuComparable {
    return this;
  }

  public *[Symbol.iterator](): Iterator<YuValue> {
    for (let i = this.index; i < this.items.length; i++) {
      yield this.items[i];
    }
  }

  public size(): ExecutionCommand {
    return number(this.items.length);
  }

  public step(): ExecutionCommand {
    if (this.index >= this.items.length) {
      return new StepCommand(YuNil.getInstance());
    }
    const item = this.items[this.index];
    const tail = new YuArray(this.items, this.index + 1);
    return new StepCommand(new LazyStepResult(item, tail));
  }

  public concat(other: YuValue): ExecutionCommand {
    const seq = other.asSequence;
    if (!seq) return raise(new UnsupportedOperation(other, "concat"));
    return seq.concatWithArray(this);
  }
  public concatWithArray(arr: YuArray): ExecutionCommand {
    return new StepCommand(new YuArray([...arr, ...this]));
  }

  public concatWithString(str: YuString): ExecutionCommand {
    return new StepCommand(new YuString(this.toJSON() + str.toJSON()));
  }

  public at(index: number) {
    return this.items[this.index + index];
  }

  public flat() {
    return new YuArray(
      [...this].flatMap((item) => {
        const seq = item.asSequence;
        return seq instanceof YuArray ? [...seq] : [item];
      }),
    );
  }

  /** Element by element, against another array; anything else is different. */
  public equals(other: YuValue): ExecutionCommand {
    // A set is equal only to a set (`YuSet.equals`).
    if (!(other instanceof YuArray) || (other.kind === "Set") !== (this.kind === "Set")) return boolean(false);
    const a = [...this];
    const b = [...other];
    if (a.length !== b.length) return boolean(false);
    const compareNext = (index: number): ExecutionCommand =>
      index >= a.length
        ? boolean(true)
        : new BindCommand(a[index].equals(b[index]), (eq) => (eq.toJSON() === true ? compareNext(index + 1) : boolean(false)));
    return compareNext(0);
  }

  /** Lexicographically, against another array; anything else is an error. */
  public compare(other: YuValue): ExecutionCommand {
    if (!(other instanceof YuArray)) return raise(new UnsupportedOperation(other, "compare"));
    const a = [...this];
    const b = [...other];
    const minLen = Math.min(a.length, b.length);
    const compareNext = (index: number): ExecutionCommand => {
      if (index >= minLen) {
        return new StepCommand(new YuNumber(a.length - b.length));
      }
      return new BindCommand(a[index].compare(b[index]), (res) =>
        (res.toJSON() as number) !== 0 ? new StepCommand(res) : compareNext(index + 1),
      );
    };
    return compareNext(0);
  }


  public toJSON(keyOrSeen?: string | Set<YuValue>): unknown {
    const seen = keyOrSeen instanceof Set ? keyOrSeen : new Set<YuValue>();
    if (seen.has(this)) return "[Circular]";
    seen.add(this);
    const result = this.index === 0
      ? this.items.map((i) => i.toJSON(seen))
      : this.items.slice(this.index).map((i) => i.toJSON(seen));
    seen.delete(this);
    return result;
  }

  /** Its text, each element written by `show`. */
  public write(show: (value: YuValue) => string): string {
    return `[${[...this].map(show).join(", ")}]`;
  }

  /** Its text when it is met again inside itself. */
  public cycleText(): string {
    return "[Circular]";
  }

  public toString(seen = new Set<YuValue>()): string {
    if (seen.has(this)) return this.cycleText();
    seen.add(this);
    const result = this.write((i) => i.toString(seen));
    seen.delete(this);
    return result;
  }
}
