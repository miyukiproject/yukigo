import { BindCommand, type ExecutionCommand } from "../../components/kernel/commands.js";
import { UnsupportedOperation } from "../../errors.js";
import { boolean, isTrue, raise } from "../../utils.js";
import { YuValue } from "../YuValue.js";

/**
 * A map: keys compared with the language's `Equal`, each with a value, in insertion order. `keys` and `values` run in parallel.
 * Looking up, putting and removing, which may ask the language's `==`, are in `components/values/collections.ts`.
 */
export class YuMap extends YuValue {
  public readonly kind = "Map";

  constructor(
    public readonly keys: YuValue[] = [],
    public readonly values: YuValue[] = [],
  ) {
    super();
  }

  get size(): number {
    return this.keys.length;
  }

  /** The index of a key equal to `key` by its own `equals`, or -1. */
  private indexOf(key: YuValue, then: (index: number) => ExecutionCommand): ExecutionCommand {
    const next = (index: number): ExecutionCommand =>
      index >= this.keys.length
        ? then(-1)
        : new BindCommand(this.keys[index].equals(key), (eq) => (isTrue(eq) ? then(index) : next(index + 1)));
    return next(0);
  }

  /** The same keys with equal values, in any order; without a context, by each value's own `equals`. */
  public equals(other: YuValue): ExecutionCommand {
    if (!(other instanceof YuMap) || other.size !== this.size) {
      return boolean(false);
    }
    const next = (index: number): ExecutionCommand =>
      index >= this.size
        ? boolean(true)
        : other.indexOf(this.keys[index], (at) =>
            at < 0
              ? boolean(false)
              : new BindCommand(this.values[index].equals(other.values[at]), (eq) => (isTrue(eq) ? next(index + 1) : boolean(false))),
          );
    return next(0);
  }

  public compare(other: YuValue): ExecutionCommand {
    return raise(new UnsupportedOperation(other, "compare"));
  }

  public toJSON(): unknown {
    return this.keys.map((key, i) => [key.toJSON(), this.values[i].toJSON()]);
  }

  /** Its text, each key and value written by `show`. */
  public write(show: (value: YuValue) => string): string {
    return `{${this.keys.map((key, i) => `${show(key)} -> ${show(this.values[i])}`).join(", ")}}`;
  }

  public toString(seen = new Set<YuValue>()): string {
    if (seen.has(this)) {
      return "{...}";
    }
    seen.add(this);
    const text = this.write((value) => value.toString(seen));
    seen.delete(this);
    return text;
  }
}
