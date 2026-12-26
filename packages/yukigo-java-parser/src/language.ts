import {
  classResolver,
  classSideResolver,
  bounded,
  type CastHook,
  DivisionByZero,
  numericCast,
  real,
  type InterpreterError,
  type LanguageDefinition,
  type MethodResolver,
  type RuntimeContext,
  type YuValue,
} from "yukigo";
import { SimpleType } from "yukigo-ast";
import { YukigoJavaParser } from "./index.js";
import { javaNatives } from "./natives/index.js";
import { checkCast } from "./natives/objects.js";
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

const PRIMITIVES = new Set(["int", "long", "short", "byte", "char", "float", "double", "boolean"]);

/** Java's primitive casts: `(int) 1e20` saturates, and `(char)` makes a char. */
const primitiveCast = numericCast({ saturate: true, charType: "char" });

/** A cast to a primitive type converts the value; to a reference type, it checks it. */
const javaCast: CastHook = (value, type, ctx) => {
  const name = type instanceof SimpleType ? type.value : "Object";
  return PRIMITIVES.has(name) ? primitiveCast(value, type, ctx) : checkCast(value, name, ctx);
};

/** The errors of the core with an exception of their own: when each applies, its class and its message. */
const specificExceptions: Array<[(error: InterpreterError) => boolean, string, (error: InterpreterError) => string]> = [
  [(e) => e.context === "FieldAccess" && e.description === "Target is not an object", "NullPointerException", () => "Cannot read a field because the value is null"],
  [(e) => e instanceof DivisionByZero, "ArithmeticException", () => "/ by zero"],
  [(e) => e.context === "StackOverflow", "StackOverflowError", (e) => e.description],
];

/**
 * An error of the core is a `RuntimeException` with its message, so `catch`
 * handles it. A field of something that is not an object (`null.x`) is a
 * `NullPointerException`, an integer division by zero an `ArithmeticException`,
 * and a call past `MAX_CALL_DEPTH` a `StackOverflowError`.
 */
const toJavaException = (error: InterpreterError, ctx: RuntimeContext): YuValue => {
  const specific = specificExceptions.find(([applies]) => applies(error));
  if (specific !== undefined) {
    return javaException(ctx, specific[1], specific[2](error));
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
    parse: (code, context) => parser().parse(code, context),
    parseExpression: (code, context) => parser().parseExpression(code, context),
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
    values: {
      stringIdentity: "reference",
      cast: javaCast,
      // Each primitive type is a domain; lowering widens operands, so `promotion` only orders mixed run-time values.
      numbers: {
        types: { byte: bounded(8), short: bounded(16), int: bounded(32), long: bounded(64), float: real({ single: true }), double: real() },
        literals: { integer: "int", real: "double" },
        promotion: ["double", "float", "long", "int", "short", "byte"],
        showRealPoint: true,
      },
    },
    linearization: "superclass-first",
  },
  errors: { toLanguageValue: toJavaException },
};
