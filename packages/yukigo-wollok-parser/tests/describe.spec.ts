import { expect } from "chai";
import { Function, Sequence, TestGroup } from "yukigo-ast";
import { YukigoWollokParser } from "../src/index";

describe("describe", () => {
  const parser = new YukigoWollokParser();
  const groupOf = (code: string): TestGroup => parser.parse(code)[0] as TestGroup;

  it("turns `method initialize()` into the group's setup", () => {
    const group = groupOf(`
      describe "d" {
        var x = 0
        method initialize() { x = 1 }
        test "t" { assert.equals(1, x) }
      }
    `);
    expect(group.setup).to.be.instanceOf(Sequence);
    expect(group.setup?.statements).to.have.lengthOf(1);
    const names = group.group.statements
      .filter((s): s is Function => s instanceof Function)
      .map((f) => f.identifier.value);
    expect(names).to.not.include("initialize");
  });

  it("has no setup without an initialize", () => {
    expect(groupOf(`describe "d" { test "t" { assert.that(true) } }`).setup).to.equal(undefined);
  });

  it("leaves the stdlib out of parse", () => {
    expect(parser.parse("object o {}")).to.have.lengthOf(1);
    expect(parser.prelude.length).to.be.greaterThan(1);
  });
});
