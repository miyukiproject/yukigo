import {
  classResolver,
  isRuntimeClass,
  nativeResolver,
  nilResolver,
  type LanguageDefinition,
  type RuntimeContext,
  YuString,
  type YuValue,
} from "yukigo";
import { YukigoWollokParser } from "./index.js";
import { primitiveNatives, providers } from "./natives/providers.js";
import { operatorSelectors } from "./transformer.js";

/** Decimal digits Wollok numbers keep, as in wollok-ts (`DECIMAL_PRECISION`). */
export const numericPrecision = 5;

// Created on first use: index.ts re-exports this module, so the class is not
// ready yet while this module loads.
let instance: YukigoWollokParser | undefined;
const parser = (): YukigoWollokParser => (instance ??= new YukigoWollokParser());

/**
 * An error of the core as a Wollok exception, so a program can catch it: a
 * pattern match failure is a `MessageNotUnderstoodException`, the rest an
 * `Exception`, each with the error's message.
 */
const toWollokException = (error: Error & { context?: string }, ctx: RuntimeContext): YuValue => {
  const message = error.message || String(error);
  const className =
    error.context === "PatternMatch" ? "MessageNotUnderstoodException" : "Exception";
  const exceptionClass = ctx.lookup(className);
  if (exceptionClass && isRuntimeClass(exceptionClass) && exceptionClass.instantiate) {
    const exception = exceptionClass.instantiate(className);
    exception.fields.set("message", new YuString(message));
    return exception;
  }
  return new YuString(message);
};

/**
 * Messages to primitives: the methods of the lang.wlk class each kind stands
 * for, upstream natives included, then yukigo's own natives for the kinds that
 * reach no class yet (method-dispatch.md, stage 6), then nil answering nil.
 */
const methodResolvers = [
  classResolver({
    Number: "Number",
    String: "String",
    Boolean: "Boolean",
    Array: "List",
  }),
  nativeResolver(primitiveNatives),
  // Wollok fails on a message to null, but stdlib code relies on nil answering
  // nil while `new` does not run `initialize()` (e.g. an Exception's stack trace).
  nilResolver(),
];

/** Wollok as a yukigo language: the stdlib as the prelude, with its natives and exceptions. */
export const wollok: LanguageDefinition = {
  contract: 1,
  name: "wollok",
  syntax: {
    parse: (code) => parser().parse(code),
    parseExpression: (code) => parser().parseExpression(code),
  },
  prelude: {
    get ast() {
      return parser().prelude;
    },
    natives: providers,
  },
  semantics: {
    evaluation: "strict",
    mutability: true,
    operatorSelectors,
    numericPrecision,
    methodResolvers,
  },
  errors: { toLanguageValue: toWollokException },
};
