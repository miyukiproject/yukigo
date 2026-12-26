import { expect } from "chai";
import { Interpreter } from "yukigo";
import {
  YukigoWollokParser,
  operatorSelectors,
  providers,
} from "../src/index";

describe("Field initializers", () => {
  const parser = new YukigoWollokParser();

  const interpreterFor = (program: string) =>
    new Interpreter(parser.parse(program), {
      nativeProviders: providers,
      operatorSelectors,
      mutability: true,
      lazyLoading: false,
    });
  const evaluate = (interpreter: Interpreter, expression: string): string =>
    interpreter.evaluate(parser.parseExpression(expression)).toString();

  describe("initialization order and scope", () => {
    const program = `
      object rosario {}
      class Ave {
        var property energia = 5
        var property doble = energia * 2
        var property ciudad = rosario
        var property triple = self.calcular()
        method calcular() = energia * 3
      }
      object fabrica {
        method heredado() = object inherits Ave(energia = 10) {}
        method propio() = object { var x = 5  var y = x + 1  method y() = y }
        method conLocal() { const rosario = 99  return new Ave() }
        method leerLocal() { const rosario = 99  return rosario }
      }
    `;
    let interpreter: Interpreter;
    beforeEach(() => {
      interpreter = interpreterFor(program);
    });

    it("lets initializers read named arguments of new", () => {
      expect(evaluate(interpreter, "new Ave(energia = 10).doble()")).to.equal("20");
    });

    it("lets anonymous objects read named arguments of their superclass", () => {
      expect(evaluate(interpreter, "fabrica.heredado().doble()")).to.equal("20");
    });

    it("evaluates the own initializers of anonymous objects", () => {
      expect(evaluate(interpreter, "fabrica.propio().y()")).to.equal("6");
    });

    it("lets initializers send messages to self", () => {
      expect(evaluate(interpreter, "new Ave(energia = 2).triple()")).to.equal("6");
    });

    it("keeps method locals out of the global scope", () => {
      expect(evaluate(interpreter, "fabrica.leerLocal()")).to.equal("99");
      expect(evaluate(interpreter, "rosario.toString()")).to.equal("rosario");
    });

    it("does not see the locals of whoever creates the object", () => {
      expect(evaluate(interpreter, "fabrica.conLocal().ciudad().toString()")).to.equal(
        "rosario",
      );
    });
  });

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
