import { expect } from "chai";
import { Fact, Rule } from "yukigo-ast";
import { YukigoPrologParser } from "../src/index.js";

describe("Clause order", () => {
  const parser = new YukigoPrologParser("");
  const kinds = (code: string): string[] =>
    parser.parse(code).map((node) => node.constructor.name);

  it("keeps a rule before a fact of the same predicate", () => {
    expect(kinds("r(X) :- X = 1.\nr(2).\n")).to.deep.equal(["Rule", "Fact"]);
  });

  it("keeps a fact between two rules of the same predicate", () => {
    const ast = parser.parse("t(X) :- X = 1.\nt(2).\nt(X) :- X = 3.\n");
    expect(ast.map((node) => node.constructor.name)).to.deep.equal(["Rule", "Fact", "Rule"]);
  });

  it("still merges consecutive rules of one predicate", () => {
    const ast = parser.parse("u(X) :- X = 1.\nu(X) :- X = 2.\nu(3).\n");
    expect(ast).to.have.lengthOf(2);
    expect(ast[0]).to.be.instanceOf(Rule);
    expect((ast[0] as Rule).equations).to.have.lengthOf(2);
    expect(ast[1]).to.be.instanceOf(Fact);
  });

  it("does not merge rules of different predicates", () => {
    expect(kinds("a(X) :- X = 1.\nb(X) :- X = 2.\n")).to.deep.equal(["Rule", "Rule"]);
  });
});
