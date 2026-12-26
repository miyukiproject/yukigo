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

  it("a list runs methods of List and Collection", () => {
    expect(evaluate("[1, 2, 3].copy()")).to.deep.equal([1, 2, 3]);
    expect(evaluate("[1, 2, 3].subList(0, 1)")).to.deep.equal([1, 2]);
    expect(evaluate("[1, 2, 3].take(2)")).to.deep.equal([1, 2]);
    expect(evaluate("[1, 2, 3].reverse()")).to.deep.equal([3, 2, 1]);
    expect(evaluate("[1, 2, 3].subList(2, 0)")).to.deep.equal([3, 2, 1]);
    expect(evaluate("(3..1).asList()")).to.deep.equal([3, 2, 1]);
    expect(evaluate("[[1], [2]].flatten()")).to.deep.equal([1, 2]);
    expect(evaluate("[1, 2, 3].average()")).to.equal(2);
    expect(evaluate("[1, 2, 3].sum()")).to.equal(6);
    expect(evaluate("[3, 1, 2].sortedBy({ a, b => a < b })")).to.deep.equal([1, 2, 3]);
    expect(evaluate("{ const l = [1] ; l.addAll([2, 3]) ; return l }.apply()")).to.deep.equal([1, 2, 3]);
  });

  it("a list reaches the upstream natives of List", () => {
    expect(evaluate("[1, 2, 3].get(1)")).to.equal(2);
    expect(evaluate("[1, 2, 3].fold(0, { a, b => a + b })")).to.equal(6);
    expect(evaluate("[1, 2, 3].join('-')")).to.equal("1-2-3");
    expect(evaluate("[1, 1, 2].withoutDuplicates()")).to.deep.equal([1, 2]);
    expect(evaluate("[1, 2, 3].findOrElse({ x => x > 5 }, { 0 })")).to.equal(0);
    expect(evaluate("[1, 2] == [1, 2]")).to.equal(true);
    expect(evaluate("[1, 2].toString()")).to.equal("[1, 2]");
  });

  it("a list runs yukigo's natives for what changes it", () => {
    expect(evaluate("{ const l = [1, 2] ; l.add(3) ; l.remove(1) ; return l }.apply()")).to.deep.equal([2, 3]);
    expect(evaluate("{ const l = [1, 2] ; l.clear() ; return l }.apply()")).to.deep.equal([]);
    expect(evaluate("{ const l = [3, 1, 2] ; l.sortBy({ a, b => a < b }) ; return l }.apply()")).to.deep.equal([1, 2, 3]);
  });

  it("a String method built on lists works", () => {
    expect(evaluate("'hola mundo'.capitalize()")).to.equal("Hola Mundo");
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

  it("methods yukigo used to reimplement behave as upstream", () => {
    expect(evaluate("3.max(5)")).to.equal(5);
    expect(evaluate("'Hola'.toLowerCase()")).to.equal("hola");
    expect(evaluate("'Hola'.printString()")).to.equal('"Hola"');
    expect(evaluate("{ var total = 0 ; 3.times({ i => total += i }) ; return total }.apply()")).to.equal(6);
  });

  it("a string native checks its argument as upstream", () => {
    expect(() => evaluate("'Hola'.contains(3)")).to.throw(/should be a string/);
  });
});
