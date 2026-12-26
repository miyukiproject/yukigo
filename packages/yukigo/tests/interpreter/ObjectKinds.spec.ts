import { expect } from "chai";
import {
  Class,
  New,
  Object as YuObject,
  Sequence,
  SymbolPrimitive,
} from "yukigo-ast";
import { Interpreter } from "../../src/interpreter/index.js";
import { RuntimeObject } from "../../src/interpreter/primitives/index.js";
import { bareLanguage } from "../bareLanguage.js";

const sym = (name: string) => new SymbolPrimitive(name);
const object = (name: string) => new YuObject(sym(name), new Sequence([]));
const klass = (name: string) =>
  new Class({ identifier: sym(name), expression: new Sequence([]) });

const kindOf = (value: unknown) => {
  expect(value).to.be.instanceOf(RuntimeObject);
  return (value as RuntimeObject).origin;
};

describe("Object kinds", () => {
  const interpreter = new Interpreter(bareLanguage(), [object("pepita"), klass("Ave")]);

  it("marks objects declared in the program", () => {
    expect(kindOf(interpreter.evaluate(sym("pepita")))).to.equal("declared");
  });

  it("marks objects written as literals inside expressions", () => {
    expect(kindOf(interpreter.evaluate(object("literal")))).to.equal("literal");
  });

  it("marks objects created from a class", () => {
    expect(kindOf(interpreter.evaluate(new New(sym("Ave"), [])))).to.equal(
      "instance",
    );
  });
});
