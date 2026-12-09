/**
 * Shared vocabulary for the toy language's forms: how a form receives its
 * arguments and the checks every form uses to reject malformed input.
 */
import {
  Equation,
  NativeBody,
  Sequence,
  SymbolPrimitive,
  VariablePattern,
  type ASTNode,
  type Expression,
} from "yukigo-ast";
import { ToySyntaxError, type SExpr } from "./reader.js";

export type ListExpr = Extract<SExpr, { kind: "list" }>;

/** What a form can ask the translator for. */
export interface FormContext {
  expression(expr: SExpr): Expression;
  sequence(exprs: SExpr[]): Sequence;
}

/** Builds the AST node of `(name args...)`. `form` is the whole list. */
export type Form = (args: SExpr[], form: ListExpr, ctx: FormContext) => ASTNode;

export const fail = (message: string, expr: SExpr): never => {
  throw new ToySyntaxError(message, expr.at);
};

export const symbolName = (expr: SExpr, what: string): string =>
  expr.kind === "symbol" ? expr.name : fail(`Expected ${what}`, expr);

export const symbol = (expr: SExpr, what: string): SymbolPrimitive =>
  new SymbolPrimitive(symbolName(expr, what));

export const parameters = (expr: SExpr): VariablePattern[] =>
  expr.kind === "list"
    ? expr.items.map((p) => new VariablePattern(symbol(p, "a parameter name")))
    : fail("Expected a parameter list", expr);

const describeArity = (min: number, max: number): string => {
  if (min === max) {
    return `${min}`;
  }
  return max === Infinity ? `at least ${min}` : `${min} to ${max}`;
};

/** Rejects a form whose argument count is outside `min..max`. */
export const checkArity = (
  args: SExpr[],
  form: ListExpr,
  min: number,
  max = min,
): void => {
  if (args.length < min || args.length > max) {
    const head = symbolName(form.items[0], "a form name");
    fail(
      `'${head}' takes ${describeArity(min, max)} arguments, got ${args.length}`,
      form,
    );
  }
};

/** The argument at `index`, or `fallback` when the form omits it. */
export const optional = (
  args: SExpr[],
  index: number,
  ctx: FormContext,
  fallback: () => Expression,
): Expression => (args.length > index ? ctx.expression(args[index]) : fallback());

export const emptySequence = (): Sequence => new Sequence([]);

const nativeKey = (expr: SExpr): string =>
  expr.kind === "string" ? expr.value : fail("Expected the native's key as a string", expr);

/**
 * The equation of `(native-fun name (params...) ["key"])` or
 * `(native-method ...)`: a `NativeBody`, with the native's key if given.
 */
export const nativeEquation = (args: SExpr[], form: ListExpr): Equation => {
  checkArity(args, form, 2, 3);
  const name = args.length === 3 ? nativeKey(args[2]) : undefined;
  return new Equation(parameters(args[1]), new NativeBody(undefined, name));
};
