import { expect } from "chai";
import { Interpreter } from "yukigo";
import { wollok, YukigoWollokParser } from "../src/index.js";

describe("Blocks", () => {
  const parser = new YukigoWollokParser();
  const interpreter = new Interpreter(
    wollok,
    parser.parse(`
      object bloques {
        const x = 1
        method sombra() { if (true) { const x = 5 } return x }
        method fuera() { if (true) { const y = 5 } return y }
        method vueltas() { var total = 0 ; [1, 2, 3].forEach { n => const doble = n * 2 ; total += doble } return total }
      }
    `),
  );
  const run = (expression: string) => interpreter.evaluate(parser.parseExpression(expression)).toJSON();

  it("keeps a block's constant inside it", () => {
    expect(run("bloques.sombra()")).to.equal(1);
  });

  it("forgets a block's constant after it", () => {
    expect(() => run("bloques.fuera()")).to.throw(/y/);
  });

  it("declares a closure's constant afresh on each call", () => {
    expect(run("bloques.vueltas()")).to.equal(12);
  });
});
