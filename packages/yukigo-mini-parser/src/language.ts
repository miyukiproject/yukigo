import type { LanguageDefinition } from "yukigo";
import { YukigoMiniParser } from "./index.js";

// Created on first use: index.ts re-exports this module, so the class is not
// ready yet while this module loads.
let instance: YukigoMiniParser | undefined;
const parser = (): YukigoMiniParser => {
  instance ??= new YukigoMiniParser();
  return instance;
};

/** mini-lang as a yukigo language: strict and mutable, with no prelude. */
export const mini: LanguageDefinition = {
  contract: 1,
  name: "mini",
  syntax: {
    parse: (code) => parser().parse(code),
    parseExpression: (code) => parser().parseExpression(code),
  },
  prelude: { ast: [], natives: new Map() },
  semantics: { evaluation: "strict", mutability: true },
};
