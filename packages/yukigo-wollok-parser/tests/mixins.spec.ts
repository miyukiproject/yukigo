import { expect } from "chai";
import { Interpreter } from "yukigo";
import { YukigoWollokParser, operatorSelectors, providers } from "../src/index";

describe("Mixins", () => {
  const parser = new YukigoWollokParser();
  const program = `
    mixin Volador { method volar() = "vuela"  method quien() = "volador" }
    mixin Nadador { method nadar() = "nada"  method quien() = "nadador" }
    mixin Educado { method saludar() = "educado" }
    mixin Formal inherits Educado {}
    mixin Ruidoso { method saludar() = "ruidoso" }
    class Animal { method comer() = "come"  method quien() = "animal" }
    class Pato inherits Volador and Nadador and Animal {}
    class Orador inherits Formal and Ruidoso {}
    object lucas inherits Volador and Animal {}
  `;
  const interpreter = new Interpreter(parser.parse(program), {
    nativeProviders: providers,
    operatorSelectors,
  });
  const run = (expression: string): string =>
    interpreter.evaluate(parser.parseExpression(expression)).toString();

  it("keeps every mixin and the superclass of a class", () => {
    expect(run("new Pato().nadar()")).to.equal("nada");
    expect(run("new Pato().comer()")).to.equal("come");
  });

  it("looks up mixins in the order they are written", () => {
    expect(run("new Pato().quien()")).to.equal("volador");
  });

  it("looks up a mixin's own mixins before the next mixin", () => {
    expect(run("new Orador().saludar()")).to.equal("educado");
  });

  it("keeps the mixins and the superclass of an object", () => {
    expect(run("lucas.volar()")).to.equal("vuela");
    expect(run("lucas.comer()")).to.equal("come");
  });
});
