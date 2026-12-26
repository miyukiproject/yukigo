import { expect } from "chai";
import {
  ArithmeticBinaryOperation,
  Attribute,
  Class,
  Expression,
  NamedArgument,
  New,
  NumberPrimitive,
  Object as YuObject,
  Sequence,
  SymbolPrimitive,
} from "yukigo-ast";
import { Interpreter } from "../../src/interpreter/index.js";
import { RuntimeObject } from "../../src/interpreter/primitives/index.js";
import { bareLanguage } from "../bareLanguage.js";

const sym = (name: string) => new SymbolPrimitive(name);
const num = (value: number) => new NumberPrimitive(value);
const attr = (name: string, value: Expression) => new Attribute(sym(name), value);
const plus = (left: Expression, right: Expression) =>
  new ArithmeticBinaryOperation("Plus", left, right);

const object = (name: string, attributes: Attribute[], superclass?: string) => {
  const node = new YuObject(sym(name), new Sequence(attributes));
  if (superclass) (node as any).extendsSymbol = sym(superclass);
  return node;
};
const klass = (name: string, attributes: Attribute[]) =>
  new Class({ identifier: sym(name), expression: new Sequence(attributes) });

const fieldOf = (target: unknown, field: string): number => {
  expect(target).to.be.instanceOf(RuntimeObject);
  return ((target as RuntimeObject).getField(field) as any).value;
};

describe("Field initializers", () => {
  it("can read sibling fields of a named object", () => {
    const interpreter = new Interpreter(bareLanguage(), [
      object("o", [attr("a", num(1)), attr("b", plus(sym("a"), num(1)))]),
    ]);

    expect(fieldOf(interpreter.evaluate(sym("o")), "b")).to.equal(2);
  });

  it("can read inherited fields of a named object", () => {
    const interpreter = new Interpreter(bareLanguage(), [
      klass("K", [attr("a", num(2))]),
      object("w", [attr("c", plus(sym("a"), num(1)))], "K"),
    ]);

    expect(fieldOf(interpreter.evaluate(sym("w")), "c")).to.equal(3);
  });

  it("can read sibling fields of an instance", () => {
    const interpreter = new Interpreter(bareLanguage(), [
      klass("K", [attr("a", num(2)), attr("b", plus(sym("a"), num(10)))]),
    ]);

    expect(fieldOf(interpreter.evaluate(new New(sym("K"), [])), "b")).to.equal(12);
  });

  it("sees named arguments and does not run initializers of given fields", () => {
    const interpreter = new Interpreter(bareLanguage(), [
      klass("P", [
        attr("x", num(0)),
        attr("y", num(0)),
        attr("sum", plus(sym("x"), sym("y"))),
      ]),
    ]);

    const instance = interpreter.evaluate(
      new New(sym("P"), [
        new NamedArgument(sym("x"), num(1)),
        new NamedArgument(sym("y"), num(2)),
      ]),
    );

    expect(fieldOf(instance, "x")).to.equal(1);
    expect(fieldOf(instance, "sum")).to.equal(3);
  });
});
