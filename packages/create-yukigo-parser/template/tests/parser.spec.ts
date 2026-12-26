import { YukigoParserPlaceholder, language } from "../src/index.js";
import { Interpreter } from "yukigo";
import {
  ArithmeticBinaryOperation,
  NumberPrimitive,
  YukigoParser,
  Return,
  SourceLocation,
} from "yukigo-ast";
import { assert } from "chai";

describe("Parser Tests", () => {
  let parser: YukigoParser;
  beforeEach(() => {
    parser = new YukigoParserPlaceholder();
  });
  it("parses basic sum", () => {
    assert.deepEqual(parser.parse("1 + 2"), [
      new Return(
        new ArithmeticBinaryOperation(
          "Plus",
          new NumberPrimitive(1, new SourceLocation(1, 1)),
          new NumberPrimitive(2, new SourceLocation(1, 5))
        )
      ),
    ]);
  });
  it("parses a single expression", () => {
    assert.instanceOf(parser.parseExpression("1 + 2"), ArithmeticBinaryOperation);
  });
});

describe("Language definition", () => {
  it("runs an expression", () => {
    const interpreter = new Interpreter(language, language.syntax.parse("1"));
    const result = interpreter.evaluate(language.syntax.parseExpression("2 * 3 + 4"));
    assert.equal(result.toJSON(), 10);
  });
});
