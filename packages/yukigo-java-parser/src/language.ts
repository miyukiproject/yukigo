import {
  classResolver,
  classSideResolver,
  type InterpreterError,
  type LanguageDefinition,
  type MethodResolver,
  type RuntimeContext,
  type YuValue,
} from "yukigo";
import { YukigoJavaParser } from "./index.js";
import { javaNatives } from "./natives/index.js";
import { javaException, javaThrow } from "./natives/support.js";

// Created on first use: index.ts re-exports this module, so the class is not
// ready yet while this module loads.
let instance: YukigoJavaParser | undefined;
const parser = (): YukigoJavaParser => {
  instance ??= new YukigoJavaParser();
  return instance;
};

/** A message to null throws `NullPointerException`, as in Java. */
const nullPointerResolver = (): MethodResolver => ({
  resolve: ({ receiver, selector }) =>
    receiver.isNil
      ? {
          kind: "native",
          impl: (_self, _args, ctx) => javaThrow(ctx, "NullPointerException", `Cannot invoke "${selector}()" because the value is null`),
        }
      : undefined,
});

/**
 * Messages to values that are not objects: strings, numbers and booleans run
 * the methods of their prelude class; an instance understands its class's
 * static methods, as Java allows; and null throws.
 */
const methodResolvers: MethodResolver[] = [
  classResolver({ String: "String", Char: "Character", Number: "Number", Boolean: "Boolean" }),
  classSideResolver(),
  nullPointerResolver(),
];

/**
 * An error of the core is a `RuntimeException` with its message, so `catch`
 * handles it. A field of something that is not an object (`null.x`) is a
 * `NullPointerException`, and a call past `MAX_CALL_DEPTH` a `StackOverflowError`.
 */
const toJavaException = (error: InterpreterError, ctx: RuntimeContext): YuValue => {
  if (error.context === "FieldAccess" && error.description === "Target is not an object") {
    return javaException(ctx, "NullPointerException", "Cannot read a field because the value is null");
  }
  if (error.context === "StackOverflow") {
    return javaException(ctx, "StackOverflowError", error.description);
  }
  return javaException(ctx, "RuntimeException", error.message === "" ? String(error) : error.message);
};

/** How deep calls can nest before a `StackOverflowError`. */
const MAX_CALL_DEPTH = 3000;

/** Java (a subset) as a yukigo language. */
export const java: LanguageDefinition = {
  contract: 1,
  name: "java",
  syntax: {
    parse: (code) => parser().parse(code),
    parseExpression: (code) => parser().parseExpression(code),
  },
  prelude: {
    get ast() {
      return parser().prelude;
    },
    natives: javaNatives,
  },
  semantics: {
    evaluation: "strict",
    mutability: true,
    operatorSelectors: { Equal: "equals" },
    methodResolvers,
    maxCallDepth: MAX_CALL_DEPTH,
    // `==` on strings compares references; equal literals share one (core J5).
    values: { stringIdentity: "reference" },
    linearization: "superclass-first",
  },
  errors: { toLanguageValue: toJavaException },
};
