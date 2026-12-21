import { expect } from "chai";
import {
  Attribute,
  Break,
  EntryPoint,
  Equation,
  Method,
  NumberPrimitive,
  Object as YuObject,
  Raise,
  Return,
  Send,
  Sequence,
  StringPrimitive,
  SymbolPrimitive,
  UnguardedBody,
  Variable,
  type ASTNode,
} from "yukigo-ast";
import { Interpreter } from "../../src/interpreter/index.js";
import { bareLanguage } from "../bareLanguage.js";

const sym = (name: string) => new SymbolPrimitive(name);
const num = (value: number) => new NumberPrimitive(value);
const main = (...statements: ASTNode[]) => new EntryPoint(sym("main"), new Sequence(statements as never));
const valueOf = (interpreter: Interpreter, node: ASTNode) => interpreter.evaluate(node).toJSON();

describe("Entry point", () => {
  it("runs the entry point and answers the value of its return", () => {
    const interpreter = new Interpreter(bareLanguage(), [main(new Return(num(7)), new Return(num(8)))]);
    expect(interpreter.run().toJSON()).to.equal(7);
  });

  it("defines the entry point's variables as globals", () => {
    const interpreter = new Interpreter(bareLanguage(), [main(new Variable(sym("x"), num(5)))]);
    interpreter.run();
    expect(valueOf(interpreter, sym("x"))).to.equal(5);
  });

  it("runs after named objects are initialized", () => {
    const getter = new Method(sym("n"), [
      new Equation([], new UnguardedBody(new Sequence([new Return(sym("n"))]))),
    ]);
    const counter = new YuObject(sym("counter"), new Sequence([new Attribute(sym("n"), num(3)), getter]));
    const interpreter = new Interpreter(bareLanguage(), [counter, main(new Return(new Send(sym("counter"), sym("n"), [])))]);
    expect(interpreter.run().toJSON()).to.equal(3);
  });

  it("is not run by evaluate", () => {
    const interpreter = new Interpreter(bareLanguage(), [main(new Variable(sym("ran"), num(1)))]);
    expect(() => interpreter.evaluate(sym("ran"))).to.throw(/Unbound variable: ran/);
  });

  it("fails on a break outside a loop", () => {
    expect(() => new Interpreter(bareLanguage(), [main(new Break())]).run()).to.throw(/'break' used outside of a loop/);
  });

  it("fails on an uncaught exception", () => {
    expect(() => new Interpreter(bareLanguage(), [main(new Raise(new StringPrimitive("boom")))]).run()).to.throw(/boom/);
  });

  it("fails to run a program with no entry point", () => {
    expect(() => new Interpreter(bareLanguage(), []).run()).to.throw(/no entry point/);
  });

  it("rejects a second entry point", () => {
    const other = new EntryPoint(sym("other"), new Sequence([]));
    expect(() => new Interpreter(bareLanguage(), [main(), other])).to.throw(/one entry point/);
  });
});
