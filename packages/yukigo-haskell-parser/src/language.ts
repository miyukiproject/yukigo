import {
  BindCommand,
  EqualityComparer,
  type ExecutionCommand,
  type LanguageDefinition,
  type NativeExtension,
  raise,
  UnsupportedOperation,
  type YuNumeric,
  StepCommand,
  YuChar,
  YuNumber,
  YuArray,
  YuBoolean,
  YuData,
  YuString,
  type YuValue,
} from "yukigo";
import { YukigoHaskellParser } from "./index.js";
import { HASKELL_MODULES } from "./modules.js";

// Created on first use: index.ts re-exports this module, so the class is not
// ready yet while this module loads.
let instance: YukigoHaskellParser | undefined;
const parser = (): YukigoHaskellParser => (instance ??= new YukigoHaskellParser());

/** The characters of a Haskell string, which may be a string or a list of characters. */
const charsOf = (value: YuValue): string => {
  const json = value.toJSON();
  return Array.isArray(json) ? json.join("") : String(json);
};

const ESCAPES: Readonly<Record<string, string>> = { "\\": "\\\\", '"': '\\"', "\n": "\\n", "\t": "\\t", "\r": "\\r" };

/** `show` of a string: quoted, with backslashes, quotes and control characters escaped. */
export const showString = (text: string): string =>
  `"${text.replace(/[\\"\n\t\r]/g, (c) => ESCAPES[c])}"`;

/** `show` of a number, a boolean or a string, as Haskell writes them. */
export const showValue = (value: YuValue): string => {
  const json: unknown = value.toJSON();
  if (typeof json === "boolean") {
    return json ? "True" : "False";
  }
  return typeof json === "string" ? showString(json) : String(json);
};

const text = (body: (value: YuValue) => string): NativeExtension =>
  (_self, [value]) => new StepCommand(new YuString(body(value)));

/** A data value's part, for `showData`: what `pick` answers of it, or an error if it is not data. */
const ofData = (pick: (value: YuData) => YuValue): NativeExtension =>
  (_self, [value], ctx) =>
    new BindCommand(ctx.forceValue(value), (forced) => {
      if (!(forced instanceof YuData)) {
        throw new Error(`showData expects a data value, not ${forced.toString()}`);
      }
      return new StepCommand(pick(forced));
    });

/** Whether `show` of a field needs parentheses: a constructor with fields, or a negative number. */
const needsParens: NativeExtension = (_self, [value], ctx) =>
  new BindCommand(ctx.forceValue(value), (forced) => {
    const json = forced.toJSON();
    const negative = typeof json === "number" && json < 0;
    return new StepCommand(new YuBoolean(negative || (forced instanceof YuData && forced.fields.length > 0)));
  });

/** `read` of a number: the whole text must be one. */
const readNumber = (text: string): ExecutionCommand => {
  const number = Number(text.trim());
  if (text.trim() === "" || Number.isNaN(number)) {
    throw new Error(`Prelude.read: no parse of ${showString(text)}`);
  }
  return new StepCommand(new YuNumber(number));
};

/** A prim on two numbers. */
const numeric =
  (op: (a: YuNumeric, b: YuValue) => ExecutionCommand): NativeExtension =>
  (_self, [a, b]) => {
    const n = a.asNumeric;
    return n === undefined ? raise(new UnsupportedOperation(a, "integer division")) : op(n, b);
  };

/** The natives of the prelude's prims, keyed by the prim's name. */
export const haskellNatives: ReadonlyMap<string, NativeExtension> = new Map([
  ["primShow", text(showValue)],
  ["primShowChar", text((value) => `'${charsOf(value)}'`)],
  ["primShowString", text((value) => showString(charsOf(value)))],
  ["primShowList", text((value) => String(value.toJSON()))],
  ["primOrd", (_self, [value]) => new StepCommand(new YuNumber(charsOf(value).codePointAt(0) ?? 0))],
  ["primChr", (_self, [value]) => new StepCommand(new YuChar(String.fromCodePoint(Number(value.toJSON()))))],
  ["primEq", (_self, [left, right], ctx) => EqualityComparer.structural(left, right, ctx)],
  // `quot`, `rem`, `div` and `mod` as the core's integer division operators.
  ["primQuot", numeric((a, b) => a.quotient(b))],
  ["primRem", numeric((a, b) => a.remainder(b))],
  ["primDiv", numeric((a, b) => a.floorDivide(b))],
  ["primMod", numeric((a, b) => a.modulo(b))],
  ["primConName", ofData((value) => new YuString(value.ctor.name))],
  ["primFields", ofData((value) => new YuArray([...value.fields]))],
  ["primNeedsParens", needsParens],
  ["primReadNumber", (_self, [value]) => readNumber(charsOf(value))],
]);

/** Haskell as a yukigo language: the prelude with its prims, and the type checker as `check`. */
export const haskell: LanguageDefinition = {
  contract: 1,
  name: "haskell",
  syntax: {
    parse: (code) => parser().parse(code),
    parseExpression: (code) => parser().parseExpression(code),
    check: (program) => parser().check(program).map((message) => ({ message })),
  },
  prelude: {
    get ast() {
      return parser().prelude;
    },
    natives: haskellNatives,
    modules: HASKELL_MODULES,
  },
  // A data value's `==` and `/=` are the prelude's functions, which an
  // instance extends (G7).
  semantics: {
    evaluation: "lazy",
    mutability: false,
    operatorSelectors: { Equal: "==", NotEqual: "/=" },
    // Strings concatenate with `++` only; a String is a [Char], compared element by element.
    values: { stringPlus: "error", sequenceEquality: "structural" },
  },
};
