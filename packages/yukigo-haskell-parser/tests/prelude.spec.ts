import { Function, NativeBody } from "yukigo-ast";
import { PRIMS, YukigoHaskellParser } from "../src/index.js";
import { assert } from "chai";
import { preludeCode } from "../src/prelude.js";

describe("PreludePdP Tests", () => {
  let parser: YukigoHaskellParser;
  beforeEach(() => {
    parser = new YukigoHaskellParser();
  });
  it("parses PreludePdP", () => {
    assert.doesNotThrow(() => parser.parse(preludeCode));
  });
  it("validates PreludePdP", () => {
    assert.isEmpty(parser.check(parser.prelude));
  });
  it("declares the prims as native functions", () => {
    const names = parser.prelude
      .filter((node): node is Function => node instanceof Function)
      .filter((fn) => fn.equations.some((eq) => eq.body instanceof NativeBody))
      .map((fn) => fn.identifier.value);
    assert.sameMembers(names, PRIMS);
  });
  it("leaves the prelude out of parse", () => {
    assert.lengthOf(parser.parse("f x = x"), 1);
  });
});
