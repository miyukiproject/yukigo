import grammar from "./parser/grammar.cjs";
import nearley from "nearley";
import { type Lowered, lower, primFunction, withPreludeEquations } from "./lowering.js";
import { TypeChecker } from "./typechecker/checker.js";
import {
  type AST,
  type ASTNode,
  type Expression,
  Function,
  TypeSignature,
  type YukigoParser,
} from "yukigo-ast";
import { preludeCode } from "./prelude.js";
import { PRIMS } from "./prims.js";
import { Token } from "moo";

interface NearleyError {
  token?: any;
  offset?: number;
  [key: string]: any;
}

class UnexpectedToken extends Error {
  constructor(token: Token) {
    super(
      `Parser: Unexpected '${token.type}' token '${token.value}' at line ${token.line} col ${token.col}.`,
    );
  }
}
class AmbiguityError extends Error {
  constructor(amountAST: number) {
    super(
      `Parser: Too much ambiguity. ${amountAST} ASTs parsed. Output not generated.`,
    );
  }
}
export class TypeError extends Error {
  constructor(errors: string[]) {
    super(`Found type errors.\n\t-${errors.join("\n\t-")}`);
  }
}


/** The function a node declares or signs, if any. */
const declaredName = (node: ASTNode): string | undefined =>
  node instanceof Function || node instanceof TypeSignature ? node.identifier.value : undefined;

export class YukigoHaskellParser implements YukigoParser {
  public errors: string[] = [];
  private preludeCache?: Lowered;
  private checker?: TypeChecker;

  private preprocessor(code: string): string {
    return code.replace(/Exception\.evaluate/g, "evaluate");
  }

  /** The user's code only: the prelude is the language's, see `prelude`. */
  public parse(code: string): AST {
    return withPreludeEquations(lower(this.feedParser(this.preprocessor(code)), this.preludeLowered.classes), this.prelude);
  }

  /** The prelude lowered, with its prims, on first use. */
  private get preludeLowered(): Lowered {
    this.preludeCache ??= lower([...PRIMS.map(primFunction), ...this.feedParser(preludeCode)]);
    return this.preludeCache;
  }

  /** The Haskell prelude with its prims, parsed on first use. */
  public get prelude(): AST {
    return this.preludeLowered.ast;
  }

  /**
   * Type checks a whole program, prelude included. Afterwards `typeOfExpression`
   * and `getKnownSymbols` answer about it.
   */
  public check(program: AST): string[] {
    this.checker = new TypeChecker();
    this.errors = this.checker.check(this.withoutShadowedPrelude(program));
    return this.errors;
  }

  /**
   * A program's own function replaces the prelude's of that name, as it does
   * at run time: a student may define `fromMaybe` or `isDigit` themselves.
   */
  private withoutShadowedPrelude(program: AST): AST {
    const prelude = new Set<ASTNode>(this.prelude);
    const own = new Set(
      program.filter((node) => !prelude.has(node)).map(declaredName).filter((name) => name !== undefined),
    );
    return program.filter((node) => !prelude.has(node) || !own.has(declaredName(node) ?? ""));
  }

  /** Parses and type checks `code` with the prelude, and throws on a type error. */
  public load(code: string): AST {
    const program = this.parse(code);
    const errors = this.check([...this.prelude, ...program]);
    if (errors.length > 0) throw new TypeError(errors);
    return program;
  }

  public parseExpression(code: string): Expression {
    const processedCode = this.preprocessor(code);
    const expr = this.feedParser(processedCode)[0];
    return expr;
  }
  private feedParser(code: string): any {
    const parser = new nearley.Parser(
      nearley.Grammar.fromCompiled(grammar as any),
    );
    try {
      parser.feed(code);
      parser.finish();
    } catch (e: unknown) {
      const error = e as NearleyError; // Assert the shape
      if (error.token) {
        throw new UnexpectedToken(error.token);
      }
      throw error;
    }
    const { results } = parser;
    if (results.length > 1) throw new AmbiguityError(results.length);
    if (results.length == 0) return [];
    return results[0];
  }
  public typeOfExpression(code: string): string {
    if (!this.checker)
      throw new Error("Type checking not initialized. Did you load a file?");

    const expr = this.parseExpression(code);
    return this.checker.inferExpression(expr);
  }
  public getKnownSymbols(): string[] {
    if (!this.checker) return [];
    return this.checker.getKnownSymbols();
  }
}

export { haskell, haskellNatives } from "./language.js";
export { PRIMS } from "./prims.js";
