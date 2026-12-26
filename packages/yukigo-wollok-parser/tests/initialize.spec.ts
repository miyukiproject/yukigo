import { expect } from "chai";
import { Interpreter } from "yukigo";
import { YukigoWollokParser, wollok } from "../src/index";

describe("initialize() runs on every new object", () => {
  const parser = new YukigoWollokParser();
  const program = `
    class A { var property x = 0  method initialize() { x = 5 } }
    class B inherits A { override method initialize() { super() x = x + 1 } }
    object contador { var property n = 1  method initialize() { n = 2 } }
  `;
  let interpreter: Interpreter;
  const evaluate = (expression: string): unknown =>
    interpreter.evaluate(parser.parseExpression(expression)).toJSON();

  beforeEach(() => {
    interpreter = new Interpreter(wollok, parser.parse(program));
  });

  it("runs a class's initialize after its fields are set", () => {
    expect(evaluate("new A().x()")).to.equal(5);
    expect(evaluate("new A(x = 1).x()")).to.equal(5);
  });

  it("runs an inherited initialize through super", () => {
    expect(evaluate("new B().x()")).to.equal(6);
  });

  it("runs a named object's initialize", () => {
    expect(evaluate("contador.n()")).to.equal(2);
  });

  it("runs the stdlib's initialize natives", () => {
    expect(evaluate("new Exception(message = 'x').getStackTraceAsString()")).to.contain("Exception: x");
    expect(evaluate("{ const d = new Dictionary() ; d.put('a', 1) ; return d.get('a') }.apply()")).to.equal(1);
    expect(evaluate("new Dictionary().size()")).to.equal(0);
    expect(evaluate("{ const d = new Dictionary() ; d.put('a', 1) ; d.put('a', 2) ; d.put('b', 3) ; d.remove('b') ; return d.values() }.apply()")).to.deep.equal([2]);
    expect(evaluate("new Range(start = 3, end = 1).step()")).to.equal(-1);
  });

  it("a message to null fails, as in Wollok", () => {
    expect(() => evaluate("{ const nada = null ; return nada.foo() }.apply()")).to.throw(/does not understand/);
  });
});
