import { assert } from "chai";
import { Import } from "yukigo-ast";
import { YukigoHaskellParser } from "../src/index.js";

describe("Imports", () => {
  let parser: YukigoHaskellParser;
  beforeEach(() => {
    parser = new YukigoHaskellParser();
  });

  it("parses a qualified import with an alias and a list", () => {
    const [node] = parser.parse("import qualified Data.Char as C (toUpper, ord)");
    assert.instanceOf(node, Import);
    const imp = node as Import;
    assert.equal(imp.module.value, "Data.Char");
    assert.equal(imp.alias?.value, "C");
    assert.isTrue(imp.qualified);
    assert.deepEqual(imp.names?.map((n) => n.value), ["toUpper", "ord"]);
  });

  it("rejects hiding with a clear message", () => {
    assert.throws(() => parser.parse("import Data.List hiding (sort)"), /hiding' is not supported/);
  });

  it("type checks a qualified name as the name it imports", () => {
    parser.load("import qualified Data.Char as C\nf :: Char -> Char\nf c = C.toUpper c");
    assert.isEmpty(parser.errors);
  });

  it("still reads a spaced dot as composition", () => {
    parser.load("f :: [Int] -> Int\nf = length . filter even");
    assert.isEmpty(parser.errors);
  });

  it("lets a program define a function the prelude also defines", () => {
    parser.load("isDigit :: Char -> Bool\nisDigit c = c == '1'\nfromMaybe :: Int -> Int\nfromMaybe x = x");
    assert.isEmpty(parser.errors);
  });
});
