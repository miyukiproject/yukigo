import grammar from "./parser/grammar.cjs";
import nearley from "nearley";
import { groupFunctionDeclarations } from "./utils/helpers.js";
import { TypeChecker } from "./typechecker/checker.js";
import {
  type AST,
  type ASTNode,
  Equation,
  type Expression,
  Function,
  Instance,
  NativeBody,
  SimpleType,
  SymbolPrimitive,
  type Type,
  TypePattern,
  TypeSignature,
  VariablePattern,
  type YukigoParser,
} from "yukigo-ast";
import { preludeCode } from "./prelude.js";
import { PRIMS } from "./prims.js";
import { typeMappings } from "./utils/types.js";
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


/** `name x = <native>`: a prim of the prelude. */
const primFunction = (name: string): Function =>
  new Function(new SymbolPrimitive(name), [
    new Equation(
      [new VariablePattern(new SymbolPrimitive("x"))],
      new NativeBody(undefined, name),
    ),
  ]);

const resolveYukigoType = (t: Type): Type => {
  if (t instanceof SimpleType) {
    const mapped = typeMappings[t.value];
    if (mapped) {
      const runtimeTypeName = mapped.replace(/^Yu/, "");
      return new SimpleType(runtimeTypeName, t.constraints, t.loc);
    }
  }
  return t;
};

/** An instance's functions as functions whose first pattern is the instance's type. */
const instanceFunctions = (instance: Instance): Function[] => {
  const yukigoType = resolveYukigoType(instance.type);
  return instance.functions.map((func) => {
    const overloadedEquations = func.equations.map(
      (eq) =>
        new Equation(
          [new TypePattern(yukigoType, eq.patterns[0]), ...eq.patterns.slice(1)],
          eq.body,
          eq.returnExpr,
          eq.loc,
        ),
    );
    return new Function(func.identifier, overloadedEquations, func.loc);
  });
};

/** The function a node declares or signs, if any. */
const declaredName = (node: ASTNode): string | undefined =>
  node instanceof Function || node instanceof TypeSignature ? node.identifier.value : undefined;

/** Instances become overloaded functions, placed first, and equations of one function are grouped. */
const lower = (nodes: AST): AST => {
  const instances: AST = [];
  const rest: AST = [];
  for (const node of nodes) {
    if (node instanceof Instance) {
      instances.unshift(...instanceFunctions(node).reverse());
    } else {
      rest.push(node);
    }
  }
  return groupFunctionDeclarations([...instances, ...rest]);
};

export class YukigoHaskellParser implements YukigoParser {
  public errors: string[] = [];
  private preludeAst?: AST;
  private checker?: TypeChecker;

  private preprocessor(code: string): string {
    return code.replace(/Exception\.evaluate/g, "evaluate");
  }

  /** The user's code only: the prelude is the language's, see `prelude`. */
  public parse(code: string): AST {
    return lower(this.feedParser(this.preprocessor(code)));
  }

  /** The Haskell prelude with its prims, parsed on first use. */
  public get prelude(): AST {
    this.preludeAst ??= lower([...PRIMS.map(primFunction), ...this.feedParser(preludeCode)]);
    return this.preludeAst;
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
