import { expect } from "chai";
import { Interpreter } from "yukigo";
import { YukigoWollokParser, providers } from "../src/index";

describe("Field initializers", () => {
  const parser = new YukigoWollokParser();

  const interpreterFor = (program: string) =>
    new Interpreter(parser.parse(program), {
      nativeProviders: providers,
      mutability: true,
      lazyLoading: false,
    });
  const evaluate = (interpreter: Interpreter, expression: string): string =>
    interpreter.evaluate(parser.parseExpression(expression)).toString();

  describe("when an initializer fails inside a method call", () => {
    const program = `
      object rosario {}
      object explota {
        var rosario = 5
        var x = self.boom()
        method boom() { throw new Exception(message = "boom") }
      }
      object despues { var c = rosario  method c() = c }
      class Fallida {
        var rosario = 5
        var x = self.boom()
        method boom() { throw new Exception(message = "boom") }
      }
    `;

    it("does not leak its scope into later named objects", () => {
      const interpreter = interpreterFor(program);
      expect(evaluate(interpreter, "rosario.toString()")).to.equal("rosario");
      expect(evaluate(interpreter, "despues.c().toString()")).to.equal("rosario");
    });

    it("does not leak its scope after an uncaught exception in new", () => {
      const interpreter = interpreterFor(program);
      expect(() => evaluate(interpreter, "new Fallida()")).to.throw();
      expect(evaluate(interpreter, "rosario.toString()")).to.equal("rosario");
    });
  });
});
