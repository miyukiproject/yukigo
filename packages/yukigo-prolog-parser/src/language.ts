import type { LanguageDefinition } from "yukigo";
import { YukigoPrologParser } from "./index.js";

// Created on first use: index.ts re-exports this module, so the class is not
// ready yet while this module loads.
let instance: YukigoPrologParser | undefined;
const parser = (): YukigoPrologParser => (instance ??= new YukigoPrologParser());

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
    natives: new Map(),
  },
  semantics: { evaluation: "lazy", mutability: true },
};
