import nearley from "nearley";
import grammar from "./grammar.cjs";
import type { Expr, Unit } from "./syntax.js";

/** A syntax error, with the position of the token the parser could not take. */
export class JavaSyntaxError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "JavaSyntaxError";
  }
}

interface UnexpectedTokenError {
  token?: { value: string; line: number; col: number };
}

const describeFailure = (error: unknown): string => {
  const { token } = error as UnexpectedTokenError;
  if (token === undefined) {
    return error instanceof Error ? error.message : String(error);
  }
  return `Unexpected '${token.value}' at line ${token.line} col ${token.col}.`;
};

/** Runs the grammar from `start` and answers its only result. */
const run = (code: string, start: string): unknown => {
  const compiled = nearley.Grammar.fromCompiled(grammar);
  compiled.start = start;
  const parser = new nearley.Parser(compiled);
  try {
    parser.feed(code);
  } catch (error) {
    throw new JavaSyntaxError(describeFailure(error));
  }
  const results = parser.results as unknown[];
  if (results.length === 0) {
    throw new JavaSyntaxError("Unexpected end of input.");
  }
  if (results.length > 1) {
    throw new JavaSyntaxError(`Ambiguous grammar: ${results.length} parses.`);
  }
  return results[0];
};

/** A compilation unit: the classes and interfaces of a source file. */
export const parseUnit = (code: string): Unit => run(code, "unit") as Unit;

/** A single expression. */
export const parseJavaExpression = (code: string): Expr => run(code, "expression") as Expr;
