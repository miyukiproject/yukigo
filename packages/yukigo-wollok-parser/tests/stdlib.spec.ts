import { expect } from "chai";
import { Interpreter } from "yukigo";
import {
  YukigoWollokParser,
  operatorSelectors,
  providers,
} from "../src/index";

describe("Wollok stdlib running on yukigo", () => {
  const parser = new YukigoWollokParser();
  const program = `
    object pepita { var energia = 100 var ciudad = rosario }
    object rosario {}
    class Ave { var energia = 5 }
    class Elefante {}
    object tom inherits Ave {}
    object fabrica { method anonimo() = object { method x() = 1 } }
  `;
  let interpreter: Interpreter;

  const evaluate = (expression: string): string =>
    interpreter.evaluate(parser.parseExpression(expression)).toString();

  beforeEach(() => {
    interpreter = new Interpreter(parser.parse(program), {
      nativeProviders: providers,
      operatorSelectors,
      mutability: true,
      lazyLoading: false,
    });
  });

  describe("kindName / toString", () => {
    it("uses the name of a named object", () => {
      expect(evaluate("pepita.kindName()")).to.equal("pepita");
      expect(evaluate("pepita.toString()")).to.equal("pepita");
      expect(evaluate("tom.toString()")).to.equal("tom");
    });

    it("uses 'a' / 'an' plus the class name for instances", () => {
      expect(evaluate("new Ave().toString()")).to.equal("an Ave");
      expect(evaluate("new Elefante().kindName()")).to.equal("an Elefante");
      expect(evaluate("new Exception(message = 'x').toString()")).to.equal(
        "an Exception",
      );
    });

    it("treats anonymous objects as instances of Object", () => {
      expect(evaluate("fabrica.anonimo().toString()")).to.equal("an Object");
    });

    it("does not infer the kind of an object from its name", () => {
      const other = new Interpreter(
        parser.parse("object anonymous_object_x {}\nclass pepita {}"),
        { nativeProviders: providers, operatorSelectors },
      );
      const evaluateIn = (expression: string) =>
        other.evaluate(parser.parseExpression(expression)).toString();

      expect(evaluateIn("anonymous_object_x.kindName()")).to.equal(
        "anonymous_object_x",
      );
      expect(evaluateIn("new pepita().kindName()")).to.equal("a pepita");
      expect(evaluate("pepita.kindName()")).to.equal("pepita");
    });

    it("answers className for stdlib classes", () => {
      expect(evaluate("new Exception(message = 'x').className()")).to.equal(
        "Exception",
      );
    });
  });

  describe("ObjectMirror", () => {
    it("resolves the value of an attribute", () => {
      expect(evaluate("new ObjectMirror(target = pepita).resolve('energia')")).to.equal("100");
      expect(
        evaluate("new ObjectMirror(target = pepita).resolve('ciudad') == rosario"),
      ).to.equal("true");
    });

    it("lists the instance variables of the target", () => {
      expect(
        evaluate(
          "new ObjectMirror(target = pepita).instanceVariables().map({ v => v.name() })",
        ),
      ).to.equal("[energia, ciudad]");
      expect(
        evaluate("new ObjectMirror(target = pepita).instanceVariables().first().toString()"),
      ).to.equal("energia=100");
    });
  });
});
