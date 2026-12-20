/**
 * How a language's values behave where languages differ
 * (docs/design/values.md). Each setting is optional: its default keeps the
 * behavior the core had before the value model.
 */
export interface ValueSemantics {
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
}
