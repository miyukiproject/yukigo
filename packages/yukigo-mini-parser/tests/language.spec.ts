import { assert } from "chai";
import { Interpreter } from "yukigo";
import { mini } from "../src/index.js";

describe("mini as a language definition", () => {
  const run = (program: string, expression: string): unknown =>
    new Interpreter(mini, mini.syntax.parse(program))
      .evaluate(mini.syntax.parseExpression(expression))
      .toJSON();

  it("parses an empty program", () => {
    assert.deepEqual(mini.syntax.parse("  "), []);
  });

  it("parses a single expression", () => {
    assert.equal(run("", "(1 + 2) * 3"), 9);
  });

  it("evaluates expressions against the program's variables", () => {
    assert.equal(run("int n := 20; int m := n + 1;", "m * 2"), 42);
  });

  it("rejects statements where an expression is expected", () => {
    assert.throws(() => mini.syntax.parseExpression("int n := 1;"));
  });
});
