import { describe, expect, it } from "vitest";
import { Function, If, NumberPrimitive, Send, Test } from "yukigo-ast";
import { read } from "../src/toy/reader";
import { ToyParser } from "../src/toy/translator";

describe("toy reader", () => {
  it("reads atoms, strings and nested lists", () => {
    const [expr] = read('(a 1 -2.5 "x\\ny" (b))');
    expect(expr.kind).toBe("list");
    if (expr.kind !== "list") return;
    expect(expr.items.map((i) => i.kind)).toEqual([
      "symbol",
      "number",
      "number",
      "string",
      "list",
    ]);
    expect(expr.items[3]).toMatchObject({ value: "x\ny" });
  });

  it("skips comments", () => {
    expect(read("; nothing here\n1 ; trailing")).toHaveLength(1);
  });

  it("reports where the syntax breaks", () => {
    expect(() => read("(a\n  (b")).toThrow("Unclosed '(' (line 2, column 3)");
    expect(() => read(")")).toThrow("Unexpected ')' (line 1, column 1)");
    expect(() => read('"open')).toThrow("Unterminated string");
  });
});

describe("toy translator", () => {
  const parser = new ToyParser();

  it("maps each form onto its AST node", () => {
    const [fun, test] = parser.parse(`
      (fun f (x) (if (> x 0) x 0))
      (test "t" (assert-true true))
    `);
    expect(fun).toBeInstanceOf(Function);
    expect(test).toBeInstanceOf(Test);
    expect(parser.parseExpression("(if true 1)")).toBeInstanceOf(If);
    expect(parser.parseExpression("(send a m 1)")).toBeInstanceOf(Send);
    expect(parser.parseExpression("42")).toBeInstanceOf(NumberPrimitive);
  });

  it("rejects unknown forms and wrong arities", () => {
    expect(() => parser.parse("(frobnicate 1)")).toThrow("Unknown form 'frobnicate'");
    expect(() => parser.parse("(if)")).toThrow("'if' takes 2 to 3 arguments, got 0");
    expect(() => parser.parse("(try 1 (oops))")).toThrow("Expected (catch name body...)");
  });
});
