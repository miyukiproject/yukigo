import grammar from "./grammar.js";
import nearley from "nearley";
import { AST, Expression, YukigoParser } from "yukigo-ast";
import type { LanguageDefinition } from "yukigo";

export class YukigoParserPlaceholder implements YukigoParser {
  public errors: string[] = [];
  constructor() {
    this.errors = [];
  }

  public parse(code: string): AST {
    return this.feedParser(code);
  }
  public parseExpression(code: string): Expression {
    return this.feedParser(code, "expression_entry");
  }
  /** Parses `code` from the grammar's start rule, or from `start` if given. */
  private feedParser(code: string, start?: string) {
    const compiled = nearley.Grammar.fromCompiled(grammar);
    if (start !== undefined) {
      compiled.start = start;
    }
    const parser = new nearley.Parser(compiled);
    try {
      parser.feed(code);
      parser.finish();
    } catch (error) {
      console.log(error);
      if ("token" in error) {
        const token = error.token;
        const message = `Parser: Unexpected '${token.type}' token '${token.value}' at line ${token.line} col ${token.col}.`;
        this.errors.push(message);
        throw Error(message);
      }
      throw error;
    }
    if (parser.results.length > 1) {
      const msg = `Parser: Too much ambiguity. ${parser.results.length} ASTs parsed. Output not generated.`;
      this.errors.push(msg);
      throw Error(msg);
    }
    if (parser.results.length == 0) {
      this.errors.push("Parser did not generate an AST.");
      throw Error("Parser did not generate an AST.");
    }
    const ast = parser.results[0];
    return ast;
  }
}

const parser = new YukigoParserPlaceholder();

/**
 * The language as yukigo runs it: pass it to `new Interpreter(language, program)`
 * or `new Tester(language, program)`.
 */
export const language: LanguageDefinition = {
  contract: 1,
  name: "yukigo-language-placeholder",
  syntax: {
    parse: (code) => parser.parse(code),
    parseExpression: (code) => parser.parseExpression(code),
  },
  // The language's library, parsed, and the natives it needs.
  prelude: { ast: [], natives: new Map() },
  semantics: { evaluation: "strict", mutability: true },
};
