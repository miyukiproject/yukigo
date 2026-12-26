import { NumberPrimitive } from "yukigo-ast";
import type { LanguageDefinition, LanguageSemantics } from "../src/index.js";

/**
 * A language with no syntax and an empty prelude, for tests that build the
 * AST by hand: strict and mutable unless `semantics` says otherwise.
 */
export const bareLanguage = (semantics: Partial<LanguageSemantics> = {}): LanguageDefinition => ({
  contract: 1,
  name: "bare",
  syntax: { parse: () => [], parseExpression: () => new NumberPrimitive(0) },
  prelude: { ast: [], natives: new Map() },
  semantics: { evaluation: "strict", mutability: true, ...semantics },
});
