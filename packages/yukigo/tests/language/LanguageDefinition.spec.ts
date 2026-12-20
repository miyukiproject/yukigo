import { expect } from "chai";
import {
  Call,
  Equation,
  Function,
  NumberPrimitive,
  Return,
  Sequence,
  SymbolPrimitive,
  UnguardedBody,
  type AST,
} from "yukigo-ast";
import {
  assemble,
  isLanguageDefinition,
  type LanguageDefinition,
  UnsupportedLanguage,
} from "../../src/language/index.js";
import { Interpreter } from "../../src/interpreter/index.js";
import { YuString } from "../../src/interpreter/primitives/index.js";
import { InterpreterError } from "../../src/interpreter/errors.js";

const constant = (name: string, value: number) =>
  new Function(new SymbolPrimitive(name), [
    new Equation(
      [],
      new UnguardedBody(new Sequence([new Return(new NumberPrimitive(value))])),
    ),
  ]);

const language = (overrides: Partial<LanguageDefinition> = {}): LanguageDefinition => ({
  contract: 1,
  name: "test",
  syntax: { parse: () => [], parseExpression: () => new NumberPrimitive(0) },
  prelude: { ast: [constant("fromPrelude", 1)], natives: new Map() },
  semantics: { evaluation: "lazy", mutability: false, values: { stringPlus: "error" } },
  ...overrides,
});

describe("Language definitions", () => {
  it("puts the prelude before the program", () => {
    const program: AST = [constant("fromProgram", 2)];
    const { ast } = assemble(language(), program);
    expect(ast.map((n) => (n as Function).identifier.value)).to.deep.equal([
      "fromPrelude",
      "fromProgram",
    ]);
  });

  it("turns the semantics into the core's configuration", () => {
    const { config } = assemble(language(), []);
    expect(config.lazyLoading).to.equal(true);
    expect(config.mutability).to.equal(false);
    expect(config.values?.stringPlus).to.equal("error");
  });

  it("takes run options apart from the language", () => {
    const { config } = assemble(language(), [], { outputMode: "all", debug: true });
    expect(config.outputMode).to.equal("all");
    expect(config.debug).to.equal(true);
  });

  it("rejects a definition written for another contract", () => {
    expect(() => assemble(language({ contract: 2 }), [])).to.throw(UnsupportedLanguage);
  });

  it("runs the language's error mapping before the run's hooks", () => {
    const mapped = new YuString("mapped");
    const { config } = assemble(
      language({ errors: { toLanguageValue: () => mapped } }),
      [],
      { hooks: [{ onInterpreterError: () => new YuString("tooling") }] },
    );
    const error = new InterpreterError("Test", "boom");
    const first = config.hooks?.[0].onInterpreterError?.(error, undefined as never);
    expect(first).to.equal(mapped);
    expect(config.hooks).to.have.lengthOf(2);
  });

  it("tells a definition from an AST", () => {
    expect(isLanguageDefinition(language())).to.equal(true);
    expect(isLanguageDefinition([])).to.equal(false);
  });

  it("lets the Interpreter run a program in a language", () => {
    const interpreter = new Interpreter(language(), [constant("fromProgram", 2)]);
    const call = (name: string) => interpreter.evaluate(new Call(new SymbolPrimitive(name), []));
    expect(call("fromPrelude").toJSON()).to.equal(1);
    expect(call("fromProgram").toJSON()).to.equal(2);
  });
});
