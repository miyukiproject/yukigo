/**
 * Shared vocabulary for the toy language's forms: how a form receives its
 * arguments and the checks every form uses to reject malformed input.
 */
import {
  ConstructorPattern,
  DefaultPattern,
  Equation,
  NativeBody,
  NumberPrimitive,
  RestPattern,
  type Pattern,
  SimpleType,
  TypePattern,
  WildcardPattern,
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
  /**
   * Translates with `translate` as logic code: a symbol that starts with an
   * uppercase letter or `_` is a logic variable there, as in Prolog.
   */
  logic<T>(translate: () => T): T;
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

/** A pattern inside `pat` or `typed`: `_`, a name, or a nested pattern. */
const subpattern = (expr: SExpr): Pattern => {
  if (expr.kind === "symbol" && expr.name === "_") {
    return new WildcardPattern();
  }
  if (expr.kind !== "list") {
    return new VariablePattern(symbol(expr, "a pattern"));
  }
  return structuredPattern(expr) ?? fail("Expected _, a name, (pat C p...) or (typed T p)", expr);
};

/** The structured patterns, by the symbol their list starts with. */
const STRUCTURED_PATTERNS: Readonly<Partial<Record<string, (rest: SExpr[]) => Pattern | undefined>>> = {
  pat: (args) =>
    args.length === 0
      ? undefined
      : new ConstructorPattern(symbol(args[0], "a constructor"), args.slice(1).map(subpattern)),
  typed: (args) =>
    args.length === 2
      ? new TypePattern(new SimpleType(symbolName(args[0], "a type"), []), subpattern(args[1]))
      : undefined,
};

/** `(pat C p...)`, a `ConstructorPattern`, or `(typed T p)`, a `TypePattern`. */
const structuredPattern = (expr: ListExpr): Pattern | undefined => {
  if (expr.items.length === 0) {
    return fail("Expected a pattern, not ()", expr);
  }
  const [head, ...rest] = expr.items;
  const build = head.kind === "symbol" ? STRUCTURED_PATTERNS[head.name] : undefined;
  return build?.(rest);
};

/** `(default name e)` or `(rest name)`. */
const modifiedParameter = (expr: ListExpr, ctx?: FormContext): Pattern => {
  const [head, name, value] = expr.items;
  const kind = symbolName(head, "default or rest");
  if (kind === "rest" && expr.items.length === 2) {
    return new RestPattern(symbol(name, "a parameter name"));
  }
  if (kind === "default" && expr.items.length === 3 && ctx !== undefined) {
    return new DefaultPattern(new VariablePattern(symbol(name, "a parameter name")), ctx.expression(value));
  }
  return fail("Expected a parameter, (default name e), (pat C p...), (typed T p) or (rest name)", expr);
};

/** A parameter: `name`, `(default name e)`, `(pat C p...)`, `(typed T p)` or, last, `(rest name)`. */
const parameter = (expr: SExpr, ctx?: FormContext): Pattern => {
  if (expr.kind !== "list") {
    return new VariablePattern(symbol(expr, "a parameter name"));
  }
  return structuredPattern(expr) ?? modifiedParameter(expr, ctx);
};

export const parameters = (expr: SExpr, ctx?: FormContext): Pattern[] =>
  expr.kind === "list"
    ? expr.items.map((p) => parameter(p, ctx))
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
/** A number atom: real when written with a point, and with its digits kept for integers past 2^53. */
export const numberLiteral = (expr: { value: number; text: string }, numericType?: string): NumberPrimitive =>
  new NumberPrimitive(expr.value, undefined, { numericType, real: expr.text.includes("."), text: expr.text });
