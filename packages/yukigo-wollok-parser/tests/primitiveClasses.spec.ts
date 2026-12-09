import { expect } from "chai";
import { Interpreter } from "yukigo";
import { YukigoWollokParser, wollok } from "../src/index";

/** Methods that only lang.wlk defines: a primitive reaches them through its class. */
describe("Primitives run the methods of their lang.wlk class", () => {
  const parser = new YukigoWollokParser();
  let interpreter: Interpreter;
  const evaluate = (expression: string): unknown =>
    interpreter.evaluate(parser.parseExpression(expression)).toJSON();

  beforeEach(() => {
    interpreter = new Interpreter(wollok, parser.parse(""));
  });

  it("a number runs methods of Number", () => {
    expect(evaluate("3.between(1, 5)")).to.equal(true);
    expect(evaluate("4.even()")).to.equal(true);
    expect(evaluate("7.isPrime()")).to.equal(true);
    expect(evaluate("3.square()")).to.equal(9);
    expect(evaluate("12.limitBetween(1, 10)")).to.equal(10);
  });

  it("a Number method that calls a native with an argument gets it", () => {
    expect(evaluate("3.7.roundUp()")).to.equal(4);
    expect(evaluate("10.lcm(4)")).to.equal(20);
  });

  it("a string runs methods of String", () => {
    expect(evaluate("''.isEmpty()")).to.equal(true);
    expect(evaluate("'hola'.take(2)")).to.equal("ho");
    expect(evaluate("'hola'.drop(1)")).to.equal("ola");
    expect(evaluate("'ab'.reverse()")).to.equal("ba");
  });

  it("a boolean runs methods of Boolean", () => {
    expect(evaluate("true.negate()")).to.equal(false);
  });

  it("the yukigo extensions still answer first", () => {
    expect(evaluate("3.max(5)")).to.equal(5);
    expect(evaluate("'Hola'.toLowerCase()")).to.equal("hola");
  });
});
