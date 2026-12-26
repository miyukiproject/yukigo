import {
  classResolver,
  decimal,
  isRuntimeClass,
  nativeResolver,
  type LanguageDefinition,
  type RuntimeContext,
  YuString,
  type YuValue,
  YuNil,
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
 * reach no class yet (method-dispatch.md, stage 6). Nothing answers a
 * message to null, which fails, as in Wollok.
 */
const methodResolvers = [
  classResolver({
    Number: "Number",
    String: "String",
    Boolean: "Boolean",
    Array: "List",
    Set: "Set",
  }),
  nativeResolver(primitiveNatives),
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
    // `"a" + 1` is `"a1"`: wollok-ts's `String.+` concatenates the other side's `toString()`.
    values: {
      stringPlus: "concat",
      // One number type, rounded to 5 decimals after each operation and on literals (C1).
      numbers: { types: { Number: decimal(numericPrecision) }, literals: { integer: "Number", real: "Number" } },
    },
    mutability: true,
    operatorSelectors,
    methodResolvers,
    /** A method that ends without `return` answers the prelude's `void`. */
    unit: (ctx) => (ctx.isDefined("void") ? ctx.lookup("void") : YuNil.getInstance()),
  },
  errors: { toLanguageValue: toWollokException },
};
