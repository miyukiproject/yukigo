import {
  type LanguageDefinition,
  type NativeExtension,
  StepCommand,
  YuString,
} from "yukigo";
import { YukigoHaskellParser } from "./index.js";
import { PRIMS } from "./prims.js";

// Created on first use: index.ts re-exports this module, so the class is not
// ready yet while this module loads.
let instance: YukigoHaskellParser | undefined;
const parser = (): YukigoHaskellParser => (instance ??= new YukigoHaskellParser());

/** The value's text, as the core's `ToString` gave it before the prims became natives. */
const toText: NativeExtension = (_self, [value]) =>
  new StepCommand(new YuString(String(value.toJSON())));

/** The natives of the prelude's prims, keyed by the prim's name. */
export const haskellNatives: ReadonlyMap<string, NativeExtension> = new Map(
  PRIMS.map((name) => [name, toText]),
);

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
  },
  semantics: { evaluation: "lazy", mutability: false },
};
