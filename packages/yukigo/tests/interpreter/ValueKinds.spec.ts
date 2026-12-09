import { expect } from "chai";
import { NumberPrimitive, Send, SymbolPrimitive } from "yukigo-ast";
import { Interpreter } from "../../src/interpreter/index.js";
import {
  YuArray,
  YuBoolean,
  YuChar,
  YuNil,
  YuNumber,
  YuString,
  type YuValue,
} from "../../src/interpreter/primitives/index.js";
import { StepCommand } from "../../src/interpreter/components/kernel/commands.js";
import type { LanguageDefinition } from "../../src/language/index.js";
import type { NativeExtension } from "../../src/interpreter/utils.js";

/** Renames classes as a minifier would, for the duration of `body`. */
const minified = (classes: object[], body: () => void): void => {
  const names = classes.map((cls) => Object.getOwnPropertyDescriptor(cls, "name"));
  classes.forEach((cls, i) => Object.defineProperty(cls, "name", { value: `m${i}` }));
  try {
    body();
  } finally {
    classes.forEach((cls, i) => Object.defineProperty(cls, "name", names[i]!));
  }
};

const values: [YuValue, string][] = [
  [new YuNumber(1), "Number"],
  [new YuString("a"), "String"],
  [new YuBoolean(true), "Boolean"],
  [YuNil.getInstance(), "Nil"],
  [new YuArray([]), "Array"],
  [new YuChar("c"), "Char"],
];

const withNatives = (natives: Record<string, NativeExtension>): LanguageDefinition => ({
  contract: 1,
  name: "kinds",
  syntax: { parse: () => [], parseExpression: () => new NumberPrimitive(0) },
  prelude: { ast: [], natives: new Map(Object.entries(natives)) },
  semantics: { evaluation: "strict", mutability: true },
});

describe("Value kinds", () => {
  it("gives every value a stable kind", () => {
    for (const [value, kind] of values) {
      expect(value.getType()).to.equal(kind);
    }
  });

  it("keeps the kind when the classes are minified", () => {
    minified([YuNumber, YuString, YuBoolean, YuNil, YuArray, YuChar], () => {
      for (const [value, kind] of values) {
        expect(value.getType()).to.equal(kind);
      }
    });
  });

  it("looks a primitive's native up by its kind", () => {
    const double: NativeExtension = (self) =>
      new StepCommand(new YuNumber((self as YuNumber).value * 2));
    const interpreter = new Interpreter(withNatives({ "Number.double": double }), []);
    const send = new Send(new NumberPrimitive(21), new SymbolPrimitive("double"), []);
    minified([YuNumber], () => {
      expect(interpreter.evaluate(send).toJSON()).to.equal(42);
    });
  });
});
