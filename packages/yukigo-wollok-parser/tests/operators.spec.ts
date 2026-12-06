import { expect } from "chai";
import { Interpreter } from "yukigo";
import {
  YukigoWollokParser,
  operatorSelectors,
  providers,
} from "../src/index";

describe("Operators defined as Wollok methods", () => {
  const parser = new YukigoWollokParser();
  const program = `
    class Plata {
      const property monto = 0
      method +(otra) = new Plata(monto = monto + otra.monto())
      method <(otra) = monto < otra.monto()
      method ==(otra) = monto == otra.monto()
    }
    object pepita {}
    object pepona {}
  `;
  let interpreter: Interpreter;

  const evaluate = (expression: string): string =>
    interpreter.evaluate(parser.parseExpression(expression)).toString();
  const date = (day: number) => `new Date(day = ${day}, month = 1, year = 2020)`;

  beforeEach(() => {
    interpreter = new Interpreter(parser.parse(program), {
      nativeProviders: providers,
      operatorSelectors,
      mutability: true,
      lazyLoading: false,
    });
  });

  it("compares dates with the stdlib operators", () => {
    expect(evaluate(`${date(1)} < ${date(2)}`)).to.equal("true");
    expect(evaluate(`${date(2)} < ${date(1)}`)).to.equal("false");
    expect(evaluate(`${date(1)} > ${date(2)}`)).to.equal("false");
    expect(evaluate(`${date(1)} <= ${date(1)}`)).to.equal("true");
    expect(evaluate(`${date(3)} >= ${date(2)}`)).to.equal("true");
  });

  it("compares dates by value", () => {
    expect(evaluate(`${date(1)} == ${date(1)}`)).to.equal("true");
    expect(evaluate(`${date(1)} == ${date(2)}`)).to.equal("false");
  });

  it("derives != from the == defined by the object", () => {
    expect(evaluate(`${date(1)} != ${date(1)}`)).to.equal("false");
    expect(evaluate(`${date(1)} != ${date(2)}`)).to.equal("true");
    expect(evaluate("new Plata(monto = 2) != new Plata(monto = 2)")).to.equal("false");
    expect(evaluate("new Plata(monto = 2) != new Plata(monto = 5)")).to.equal("true");
  });

  it("subtracts dates", () => {
    expect(evaluate(`${date(10)} - ${date(1)}`)).to.equal("9");
  });

  it("uses operators defined by the program", () => {
    expect(
      evaluate("(new Plata(monto = 2) + new Plata(monto = 3)).monto()"),
    ).to.equal("5");
    expect(evaluate("new Plata(monto = 2) < new Plata(monto = 3)")).to.equal("true");
    expect(evaluate("new Plata(monto = 2) == new Plata(monto = 2)")).to.equal("true");
  });

  it("uses the == defined by the object in collections", () => {
    expect(
      evaluate("[new Plata(monto = 2)].contains(new Plata(monto = 2))"),
    ).to.equal("true");
    expect(
      evaluate("[new Plata(monto = 2), new Plata(monto = 2)].asSet().size()"),
    ).to.equal("1");
    expect(
      evaluate("[new Plata(monto = 2)].remove(new Plata(monto = 2)).size()"),
    ).to.equal("0");
    expect(evaluate("[pepita].contains(pepona)")).to.equal("false");
  });

  it("keeps identity semantics for objects without operators", () => {
    expect(evaluate("pepita == pepita")).to.equal("true");
    expect(evaluate("pepita == pepona")).to.equal("false");
    expect(evaluate("pepita === pepita")).to.equal("true");
  });
});
