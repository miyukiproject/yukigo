import { expect } from "chai";
import { Interpreter, YuString, type InterpreterConfig } from "yukigo";
import {
  YukigoWollokParser,
  operatorSelectors,
  providers,
} from "../src/index";

describe("Upstream natives", () => {
  const parser = new YukigoWollokParser();
  const program = `
    object pepita {
      method atrapar(bloque) {
        try { bloque.apply() return "no falló" } catch e { return e.message() }
      }
    }
    class Ave {}
  `;

  // Same conversion the Wollok runner configures: interpreter errors become
  // Wollok exceptions, so a program can catch them.
  const toWollokException: InterpreterConfig["hooks"] = [
    {
      onInterpreterError: (error, ctx) => {
        const exception = (ctx.lookup("Exception") as any).instantiate("Exception");
        exception.fields.set("message", new YuString(error.message));
        return exception;
      },
    },
  ];

  let interpreter: Interpreter;
  const evaluate = (expression: string): string =>
    interpreter.evaluate(parser.parseExpression(expression)).toString();
  const date = (day: number, month = 1, year = 2020) =>
    `new Date(day = ${day}, month = ${month}, year = ${year})`;

  beforeEach(() => {
    interpreter = new Interpreter(parser.parse(program), {
      nativeProviders: providers,
      operatorSelectors,
      hooks: toWollokException,
    });
  });

  it("runs the Date natives of wollok-ts", () => {
    expect(evaluate(`${date(31)}.plusDays(1).shortDescription()`)).to.equal("2/1/2020");
    expect(evaluate(`${date(1, 3)}.minusDays(1).day()`)).to.equal("29");
    expect(evaluate(`${date(29, 2)}.plusYears(1).day()`)).to.equal("28");
    expect(evaluate(`${date(1)}.isLeapYear()`)).to.equal("true");
    expect(evaluate(`${date(6, 12, 2026)}.internalDayOfWeek()`)).to.equal("7");
  });

  it("gives every object its own identity", () => {
    expect(evaluate("pepita.identity() == pepita.identity()")).to.equal("true");
    expect(evaluate("pepita.identity() == new Ave().identity()")).to.equal("false");
  });

  it("lets the program catch the errors natives raise", () => {
    expect(evaluate("pepita.atrapar({ pepita.checkNotNull(null, 'm') })")).to.contain(
      "does not allow to receive null values",
    );
    expect(evaluate(`pepita.atrapar({ ${date(1)}.plusDays("x") })`)).to.contain(
      "should be a number",
    );
  });

  it("describes exceptions", () => {
    expect(evaluate("new Exception(message = 'x').getStackTraceAsString()")).to.contain(
      "Exception: x",
    );
  });

  it("prints with console.println", () => {
    const printed: unknown[] = [];
    const log = console.log;
    console.log = (...args: unknown[]) => printed.push(...args);
    try {
      evaluate("console.println('hola')");
    } finally {
      console.log = log;
    }
    expect(printed).to.deep.equal(["hola"]);
  });
});
