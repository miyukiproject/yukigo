import type { YuValue } from "../YuValue.js";
import { YuArray } from "./YuArray.js";

/**
 * A tuple: a fixed-size sequence that is a kind of its own, so a language
 * that keeps sequences apart by kind (`sequenceEquality: "by-kind"`) tells it
 * from a list with the same elements. Everything else is a list's.
 */
export class YuTuple extends YuArray {
  public override readonly kind: string = "Tuple";

  public override write(show: (value: YuValue) => string): string {
    return `(${[...this].map(show).join(", ")})`;
  }

  public override cycleText(): string {
    return "(...)";
  }
}
