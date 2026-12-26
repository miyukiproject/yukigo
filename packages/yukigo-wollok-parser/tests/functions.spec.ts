import { expect } from "chai";
import { Interpreter, isRuntimeObject } from "yukigo";
import { wollok, YukigoWollokParser } from "../src/index.js";

describe("Functions", () => {
  const parser = new YukigoWollokParser();
  const interpreter = new Interpreter(
    wollok,
    parser.parse(`
      object pepita {
        var energia = 10
        method volar() { energia = energia - 1 }
        method energia() = energia
        method contar(primero, resto...) = resto.size()
      }
    `),
  );
  const run = (expression: string) => interpreter.evaluate(parser.parseExpression(expression));

  it("answers void from a method that ends without return", () => {
    const result = run("pepita.volar()");
    expect(isRuntimeObject(result) && result.identifier).to.equal("void");
  });

  it("passes variable arguments as a list", () => {
    expect(run("pepita.contar(1)").toJSON()).to.equal(0);
    expect(run("pepita.contar(1, 2, 3)").toJSON()).to.equal(2);
  });

  it("answers the expression of a method declared with =", () => {
    expect(run("pepita.energia()").toJSON()).to.equal(9);
  });
});
