/**
 * Translator for the toy language: each form maps onto exactly one yukigo AST
 * node (or one fixed group of nodes, such as a function and its equation),
 * so a toy program exercises the interpreter core and never a parser's own
 * decisions. The forms are documented in README.md.
 */
import {
  BooleanPrimitive,
  NilPrimitive,
  NumberPrimitive,
  Self,
  Super,
  Sequence,
  StringPrimitive,
  SymbolPrimitive,
  LogicVariable,
  WildcardPattern,
  type AST,
  type ASTNode,
  type Expression,
  type YukigoParser,
} from "yukigo-ast";
import { CORE_FORMS } from "./forms/core.js";
import { DATA_FORMS } from "./forms/data.js";
import { LOGIC_FORMS } from "./forms/logic.js";
import { LOOP_FORMS } from "./forms/loops.js";
import { OBJECT_FORMS } from "./forms/objects.js";
import { TESTING_FORMS } from "./forms/testing.js";
import { read, ToySyntaxError, type SExpr } from "./reader.js";
import { fail, type Form, type FormContext, type ListExpr, symbolName } from "./syntax.js";

const FORMS: Partial<Record<string, Form>> = {
  ...CORE_FORMS,
  ...DATA_FORMS,
  ...LOOP_FORMS,
  ...OBJECT_FORMS,
  ...LOGIC_FORMS,
  ...TESTING_FORMS,
};

const ATOMS: Partial<Record<string, () => ASTNode>> = {
  true: () => new BooleanPrimitive(true),
  false: () => new BooleanPrimitive(false),
  nil: () => new NilPrimitive(null),
  self: () => new Self(),
  super: () => new Super([]),
};

/** How many logic forms the symbol being translated is inside. */
let logicDepth = 0;

const context: FormContext = {
  expression: (expr) => translate(expr),
  sequence: (exprs) => new Sequence(exprs.map(translate)),
  logic: (translateLogic) => {
    logicDepth++;
    try {
      return translateLogic();
    } finally {
      logicDepth--;
    }
  },
};

function translateList(expr: ListExpr): ASTNode {
  if (expr.items.length === 0) {
    return fail("Empty form", expr);
  }
  const [head, ...args] = expr.items;
  const name = symbolName(head, "a form name");
  const form = FORMS[name];
  return form === undefined
    ? fail(`Unknown form '${name}'`, head)
    : form(args, expr, context);
}

/** In logic code, `_` and a name that starts with an uppercase letter or `_` are variables. */
function logicSymbol(name: string): ASTNode | undefined {
  if (logicDepth === 0) {
    return undefined;
  }
  if (name === "_") {
    return new WildcardPattern();
  }
  return /^[A-Z_]/.test(name) ? new LogicVariable(new SymbolPrimitive(name)) : undefined;
}

function translateSymbol(name: string): ASTNode {
  const atom = ATOMS[name];
  return atom?.() ?? logicSymbol(name) ?? new SymbolPrimitive(name);
}

function translate(expr: SExpr): ASTNode {
  switch (expr.kind) {
    case "number":
      return new NumberPrimitive(expr.value);
    case "string":
      return new StringPrimitive(expr.value);
    case "symbol":
      return translateSymbol(expr.name);
    case "list":
      return translateList(expr);
  }
}

/** The toy language's parser, with the same interface as the real ones. */
export class ToyParser implements YukigoParser {
  public errors: string[] = [];

  public parse = (code: string): AST => read(code).map(translate);

  public parseExpression = (code: string): Expression => {
    const exprs = read(code);
    if (exprs.length !== 1) {
      throw new ToySyntaxError(`Expected one expression, got ${exprs.length}`, {
        line: 1,
        column: 1,
      });
    }
    return context.expression(exprs[0]);
  };
}
