import {
  type LanguageDefinition,
  type NativeExtension,
  StepCommand,
  YuChar,
  YuNumber,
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

/** The natives of the prelude's prims, keyed by the prim's name. */
export const haskellNatives: ReadonlyMap<string, NativeExtension> = new Map([
  ["primShow", text(showValue)],
  ["primShowChar", text((value) => `'${charsOf(value)}'`)],
  ["primShowString", text((value) => showString(charsOf(value)))],
  ["primShowList", text((value) => String(value.toJSON()))],
  ["primOrd", (_self, [value]) => new StepCommand(new YuNumber(charsOf(value).codePointAt(0) ?? 0))],
  ["primChr", (_self, [value]) => new StepCommand(new YuChar(String.fromCodePoint(Number(value.toJSON()))))],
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
  semantics: { evaluation: "lazy", mutability: false },
};
