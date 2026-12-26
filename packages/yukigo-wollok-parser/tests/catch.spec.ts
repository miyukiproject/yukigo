import { expect } from "chai";
import { Interpreter } from "yukigo";
import { YukigoWollokParser, operatorSelectors, providers } from "../src/index";

describe("Typed catch", () => {
  const parser = new YukigoWollokParser();
  const program = `
    class ProblemaDeDominio inherits DomainException {}
    object manejador {
      method manejar(error) {
        try { throw error }
        catch e : MessageNotUnderstoodException { return "mnu" }
        catch e : DomainException { return "dominio" }
        catch e { return "otro" }
      }
    }
  `;
  const interpreter = new Interpreter(parser.parse(program), {
    nativeProviders: providers,
    operatorSelectors,
  });
  const handle = (exception: string): string =>
    interpreter
      .evaluate(parser.parseExpression(`manejador.manejar(${exception})`))
      .toString();

  it("uses the first catch whose type matches", () => {
    expect(handle("new DomainException(message = 'x')")).to.equal("dominio");
  });

  it("matches subclasses of the caught type", () => {
    expect(handle("new ProblemaDeDominio(message = 'x')")).to.equal("dominio");
  });

  it("catches anything with an untyped catch", () => {
    expect(handle("new Exception(message = 'x')")).to.equal("otro");
  });
});
