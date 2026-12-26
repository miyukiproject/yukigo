import { expect } from "chai";
import { Interpreter } from "yukigo";
import { wollok, YukigoWollokParser } from "../src/index.js";

describe("Programs", () => {
  const parser = new YukigoWollokParser();
  const source = `
    object contador {
      var property n = 0
      method sumar() { n = n + 1 }
    }
    program principal {
      const veces = 2
      contador.sumar()
      contador.sumar()
    }
  `;

  it("runs a program with Interpreter.run", () => {
    const interpreter = new Interpreter(wollok, parser.parse(source));
    interpreter.run();
    expect(interpreter.evaluate(parser.parseExpression("contador.n()")).toJSON()).to.equal(2);
  });

  it("does not run the program while building", () => {
    const interpreter = new Interpreter(wollok, parser.parse(source));
    expect(interpreter.evaluate(parser.parseExpression("contador.n()")).toJSON()).to.equal(0);
    expect(() => interpreter.evaluate(parser.parseExpression("veces"))).to.throw(/veces/);
  });
});
