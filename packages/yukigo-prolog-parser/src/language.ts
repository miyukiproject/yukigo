import { type LanguageDefinition, real, unbounded } from "yukigo";
import type { ArithmeticBinaryOperator, ArithmeticUnaryOperator } from "yukigo-ast";
import { YukigoPrologParser } from "./index.js";
import { NATIVE_PREDICATES } from "./natives.js";

// Created on first use: index.ts re-exports this module, so the class is not
// ready yet while this module loads.
let instance: YukigoPrologParser | undefined;
const parser = (): YukigoPrologParser => (instance ??= new YukigoPrologParser());

/** The functors `is` and the arithmetic comparisons evaluate, by name and arity. */
const EVALUABLE: ReadonlyMap<string, ArithmeticBinaryOperator | ArithmeticUnaryOperator> = new Map([
  ["+/2", "Plus"],
  ["-/2", "Minus"],
  ["*/2", "Multiply"],
  ["//2", "Divide"],
  ["///2", "Quotient"],
  ["mod/2", "Modulo"],
  ["rem/2", "Remainder"],
  ["div/2", "FloorDivide"],
  ["-/1", "Negation"],
  ["abs/1", "Absolute"],
  ["sqrt/1", "Sqrt"],
  ["round/1", "Round"],
  ["max/2", "Max"],
] as const);

/** Prolog as a yukigo language: plunit tests are lowered by the parser, the std is the prelude. */
export const prolog: LanguageDefinition = {
  contract: 1,
  name: "prolog",
  syntax: {
    parse: (code) => parser().parse(code),
    parseExpression: (code) => parser().parseExpression(code),
  },
  prelude: {
    get ast() {
      return parser().prelude;
    },
    natives: NATIVE_PREDICATES,
  },
  semantics: {
    evaluation: "lazy",
    mutability: true,
    // SWI-Prolog's policies: no occurs check, and an unknown predicate is an error.
    logic: { evaluable: EVALUABLE, occursCheck: false, unknownPredicate: "error" },
    // Unbounded integers and double floats; `4 / 2` is the integer 2, as in SWI-Prolog.
    values: {
      numbers: {
        types: { integer: unbounded(), float: real() },
        literals: { integer: "integer", real: "float" },
        exactDivision: true,
        roundToInteger: true,
        showRealPoint: true,
      },
    },
  },
};
