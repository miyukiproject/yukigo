import { expect } from "chai";
import { NumberPrimitive, Print, StringPrimitive } from "yukigo-ast";
import { Interpreter } from "../../src/index.js";
import { bareLanguage } from "../bareLanguage.js";

const printed = (interpreter: Interpreter, node: Print): string[] => {
  const lines: string[] = [];
  const original = console.log;
  console.log = (...args: unknown[]) => lines.push(args.map(String).join(" "));
  try {
    interpreter.evaluate(node);
  } finally {
    console.log = original;
  }
  return lines;
};

describe("Print", () => {
  it("writes a value's text by default", () => {
    expect(printed(new Interpreter(bareLanguage(), []), new Print(new NumberPrimitive(3)))).to.deep.equal(["3"]);
  });

  it("writes what the language's display answers", () => {
    const interpreter = new Interpreter(bareLanguage({ display: (value) => `<${value.toString()}>` }), []);
    expect(printed(interpreter, new Print(new StringPrimitive("hi")))).to.deep.equal(["<hi>"]);
  });
});
