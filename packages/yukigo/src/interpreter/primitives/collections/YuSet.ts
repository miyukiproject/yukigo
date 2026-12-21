import { BindCommand, type ExecutionCommand } from "../../components/kernel/commands.js";
import { boolean, isTrue } from "../../utils.js";
import { YuArray } from "../sequences/YuArray.js";
import type { YuValue } from "../YuValue.js";

/** Whether `value` equals one of `items`, by each value's own `equals`. */
export const containsEqual = (items: readonly YuValue[], value: YuValue): ExecutionCommand => {
  const next = (index: number): ExecutionCommand =>
    index >= items.length
      ? boolean(false)
      : new BindCommand(items[index].equals(value), (eq) => (isTrue(eq) ? boolean(true) : next(index + 1)));
  return next(0);
};

/**
 * A set: distinct elements under the language's `Equal`, in insertion order
 * It is a sequence, so it iterates and has a size, but it is
 * equal only to a set with the same elements, in any order. Adding, removing
 * and membership, which may ask the language's `==`, are in
 * `components/values/collections.ts`.
 */
export class YuSet extends YuArray {
  public override readonly kind: string = "Set";

  /** The same elements, in any order; without a context, by each element's own `equals`. */
  public override equals(other: YuValue): ExecutionCommand {
    if (!(other instanceof YuSet) || other.items.length !== this.items.length) {
      return boolean(false);
    }
    const next = (index: number): ExecutionCommand =>
      index >= this.items.length
        ? boolean(true)
        : new BindCommand(containsEqual(other.items, this.items[index]), (has) => (isTrue(has) ? next(index + 1) : boolean(false)));
    return next(0);
  }

  public override toString(seen = new Set<YuValue>()): string {
    if (seen.has(this)) {
      return "#{...}";
    }
    seen.add(this);
    const text = `#{${this.items.map((item) => item.toString(seen)).join(", ")}}`;
    seen.delete(this);
    return text;
  }
}
