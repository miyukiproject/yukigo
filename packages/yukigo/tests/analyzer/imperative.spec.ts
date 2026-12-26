import { expect } from "chai";
import {
  Equation,
  For,
  Function,
  NumberPrimitive,
  Return,
  Sequence,
  SymbolPrimitive,
  UnguardedBody,
  Yield,
} from "yukigo-ast";
import { Analyzer } from "../../src/analyzer/index.js";

const functionReturning = (name: string, body: Sequence["statements"][number]): Function =>
  new Function(new SymbolPrimitive(name), [new Equation([], new UnguardedBody(new Sequence([body])))]);

const passes = (ast: Function[], inspection: string, args: string[] = [], expected = true): boolean =>
  new Analyzer().analyze(ast, [{ inspection, args, expected }])[0].passed;

describe("Imperative Inspections", () => {
  const foreach = functionReturning("each", new For(new Sequence([new NumberPrimitive(1)]), []));
  const comprehension = functionReturning("squares", new For(new Yield(new NumberPrimitive(1)), []));

  it("UsesForeach detects a for over generators", () => {
    expect(passes([foreach], "UsesForeach")).to.be.true;
  });

  it("UsesForeach does not count a for that yields, which is a comprehension", () => {
    expect(passes([comprehension], "UsesForeach", [], false)).to.be.true;
  });

  it("UsesLoop counts a for over generators, as Mulang does", () => {
    expect(passes([foreach], "UsesLoop")).to.be.true;
    expect(passes([comprehension], "UsesLoop", [], false)).to.be.true;
  });
});

describe("DeclaresRecursively", () => {
  const recursive = functionReturning("fact", new Return(new SymbolPrimitive("fact")));
  const plain = functionReturning("doble", new Return(new NumberPrimitive(2)));

  it("detects a declaration that calls itself", () => {
    expect(passes([recursive, plain], "DeclaresRecursively", ["fact"])).to.be.true;
  });

  it("does not count a declaration that does not call itself", () => {
    expect(passes([recursive, plain], "DeclaresRecursively", ["doble"], false)).to.be.true;
  });
});
