import { AST, Expression, YukigoParser } from "yukigo-ast";
import * as parse from "wollok-ts/dist/parser.js";
import { WollokToYukigoTransformer, operatorSelectors } from "./transformer.js";
import { lang, lib, mirror } from "./generated/stdlib.js";
import { Failure } from "parsimmon";

class UnexpectedToken extends Error {
  constructor(line: number, column: number, expectation: string) {
    super(
      `Parse error at line ${line} column ${column}: expected ${expectation}.`,
    );
  }
}
export class YukigoWollokParser implements YukigoParser {
  public errors: string[] = [];
  /** Wollok's stdlib: `lang`, `lib` and `mirror`. `parse` leaves it out. */
  public readonly prelude: AST;
  /** Mixins declared by the prelude. */
  private preludeMixins: ReadonlySet<string> = new Set();
  /** Mixins declared by the prelude and the last parsed program. */
  private mixins: ReadonlySet<string> = new Set();

  constructor() {
    const preludeParseRes = parse.File("example").parse([lang, lib, mirror].join("\n"));

    if (preludeParseRes.status === false)
      throw this.handleUnexpectedToken(preludeParseRes);

    const transformer = new WollokToYukigoTransformer();
    this.prelude = transformer.transform(preludeParseRes.value);
    this.preludeMixins = transformer.mixins;
    this.mixins = transformer.mixins;

    this.errors = [];
  }

  public parse(code: string): AST {
    let cleanedCode = expandFixtures(code)
      .replace(/\r\n/g, "\n")
      .replace(/\r/g, "\n");

    // A top-level `const x = new C(...)` of a solution is a named object; a
    // field of that shape inside an object or class, which is indented, stays.
    if (!cleanedCode.includes("describe ") && !cleanedCode.includes("test ")) {
      cleanedCode = cleanedCode.replace(
        /^const\s+(\w+)\s*=\s*new\s+(\w+)\((.*)\)/gm,
        "object $1 inherits $2($3) {}",
      );
    }
    cleanedCode = cleanedCode.replace(
      /\.forEach\s*\{([^}]+)\}/g,
      (match, body) => {
        const flattenedBody = body.replace(/\n/g, " ");
        return `.forEach({${flattenedBody}})`;
      },
    );

    const fullCode = cleanedCode;
    const parserResult = parse.File("example").parse(fullCode);
    if (parserResult.status === false)
      throw this.handleUnexpectedToken(parserResult);
    const resultAST = parserResult.value;
    const transformer = new WollokToYukigoTransformer(this.preludeMixins);

    const yukigoAst = transformer.transform(resultAST);
    this.mixins = transformer.mixins;

    return yukigoAst;
  }
  public parseExpression(code: string): Expression {
    const parserResult = parse.Expression.parse(code);
    if (parserResult.status === false)
      throw this.handleUnexpectedToken(parserResult);
    const resultAST = parserResult.value;

    const transformer = new WollokToYukigoTransformer(this.mixins);
    const yukigoAst = transformer.transformExpr(resultAST);

    return yukigoAst;
  }
  private handleUnexpectedToken(result: Failure): UnexpectedToken {
    const { index, expected } = result;
    const expectation = expected.join(" or ");
    return new UnexpectedToken(index.line, index.column, expectation);
  }
}

function expandFixtures(code: string): string {
  let index = 0;
  while (true) {
    const descMatch = code.indexOf("describe ", index);
    if (descMatch === -1) break;

    const openBrace = code.indexOf("{", descMatch);
    if (openBrace === -1) {
      index = descMatch + 9;
      continue;
    }

    const closeBrace = findMatchingBrace(code, openBrace);
    if (closeBrace === -1) {
      index = descMatch + 9;
      continue;
    }

    const describeContent = code.substring(openBrace + 1, closeBrace);

    const fixtureIndex = describeContent.indexOf("fixture");
    if (fixtureIndex !== -1) {
      const fixtureOpen = describeContent.indexOf("{", fixtureIndex);
      if (fixtureOpen !== -1) {
        const fixtureClose = findMatchingBrace(describeContent, fixtureOpen);
        if (fixtureClose !== -1) {
          const fixtureBody = describeContent.substring(
            fixtureOpen + 1,
            fixtureClose,
          );

          let newDescContent =
            describeContent.substring(0, fixtureIndex) +
            describeContent.substring(fixtureClose + 1);

          let testIdx = 0;
          while (true) {
            const nextTest = newDescContent.indexOf("test ", testIdx);
            if (nextTest === -1) break;
            const testOpen = newDescContent.indexOf("{", nextTest);
            if (testOpen === -1) {
              testIdx = nextTest + 5;
              continue;
            }
            newDescContent =
              newDescContent.substring(0, testOpen + 1) +
              "\n" +
              fixtureBody +
              "\n" +
              newDescContent.substring(testOpen + 1);
            testIdx = testOpen + 1 + fixtureBody.length + 2;
          }

          code =
            code.substring(0, openBrace + 1) +
            newDescContent +
            code.substring(closeBrace);
        }
      }
    }

    index = closeBrace + 1;
  }
  return code;
}

function findMatchingBrace(str: string, openIndex: number): number {
  let count = 1;
  for (let i = openIndex + 1; i < str.length; i++) {
    if (str[i] === "{") count++;
    else if (str[i] === "}") {
      count--;
      if (count === 0) return i;
    }
  }
  return -1;
}

export { providers } from "./natives/providers.js";
export { wollok, numericPrecision } from "./language.js";
export { operatorSelectors };
