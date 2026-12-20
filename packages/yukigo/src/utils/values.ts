import type { CastHook } from "../interpreter/components/values/casts.js";
import type { YuValue } from "../interpreter/primitives/index.js";
import type { NumbersConfig } from "../interpreter/components/values/numericTypes.js";

/**
 * How a language's values behave where languages differ
 * (docs/design/values.md). Each setting is optional: its default keeps the
 * behavior the core had before the value model.
 */
export interface ValueSemantics {
  /**
   * The language's numeric types, each a domain made with the core's
   * factories (`bounded`, `unbounded`, `real`, `decimal`), the types of
   * literals, and the promotion order (values.md §3.1). Unset: one real type,
   * `Number`.
   */
  numbers?: NumbersConfig;
  /**
   * `+` with a string on one side and another kind on the other:
   * `"concat"` (default) writes the other side with the language's `display`
   * and concatenates (Wollok's `"a" + 1`); `"error"` refuses it, for
   * languages that concatenate only strings, or only with `Concat`.
   */
  stringPlus?: "concat" | "error";
  /**
   * Whether sequences of different kinds can be equal. `"structural"` (the
   * default) compares any two sequences element by element, so a string
   * equals the list of its chars, as Haskell's `String` is `[Char]`.
   * `"by-kind"` keeps strings, lists and tuples apart even with the same
   * elements (Python's `(1, 2) != [1, 2]`); lists stay equal to lazy lists.
   */
  sequenceEquality?: "structural" | "by-kind";
  /**
   * What `Same` compares on strings. `"value"` (the default) compares their
   * text. `"reference"` makes every string built at run time a distinct
   * object, while equal literals share one, as Java interns them.
   */
  stringIdentity?: "value" | "reference";
  /**
   * What `TypeCast` does: the value converted to the type, or an error
   * `numericCast` is one made of the core's conversions.
   * Unset: a cast leaves the value as it is.
   */
  cast?: CastHook;
  /**
   * How `If`, `While`, `For` filters, `Not`, `And` and `Or` read a value that
   * is not a boolean: `true` or `false`, or `undefined` for "not a condition",
   * which raises as without the hook (C's `if (n)`, Python's empty list).
   * Unset: only booleans are conditions. `And` and `Or` answer a boolean.
   */
  truthy?(value: YuValue): boolean | undefined;
}
