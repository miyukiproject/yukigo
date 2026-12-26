/** Forms for algebraic data types: declarations, building and copying values. */
import {
  Constructor,
  DataExpression,
  Field,
  FieldExpression,
  Record as RecordNode,
  RecordUpdate,
  SimpleType,
  SymbolPrimitive,
} from "yukigo-ast";
import type { SExpr } from "../reader.js";
import { checkArity, fail, type Form, type FormContext, symbol, symbolName } from "../syntax.js";

/** `(C field...)`: a field is a name, or `_` for a positional one. */
const constructor = (expr: SExpr): Constructor => {
  if (expr.kind !== "list" || expr.items.length === 0) {
    return fail("Expected (Constructor field...)", expr);
  }
  const [name, ...fields] = expr.items;
  return new Constructor(
    symbol(name, "a constructor name"),
    fields.map((field) => {
      const fieldName = symbolName(field, "a field name or _");
      return new Field(fieldName === "_" ? undefined : new SymbolPrimitive(fieldName), new SimpleType("Any", []));
    }),
  );
};

/** `(name e)` pairs, as the fields of `make` and `update`. */
const fieldExpressions = (exprs: SExpr[], ctx: FormContext): FieldExpression[] =>
  exprs.map((expr) => {
    if (expr.kind !== "list" || expr.items.length !== 2) {
      return fail("Expected (field e)", expr);
    }
    return new FieldExpression(symbol(expr.items[0], "a field name"), ctx.expression(expr.items[1]));
  });

export const DATA_FORMS: Partial<Record<string, Form>> = {
  data: (args, form) => {
    checkArity(args, form, 2, Infinity);
    return new RecordNode(symbol(args[0], "a type name"), args.slice(1).map(constructor));
  },
  make: (args, form, ctx) => {
    checkArity(args, form, 1, Infinity);
    return new DataExpression(symbol(args[0], "a constructor name"), fieldExpressions(args.slice(1), ctx));
  },
  update: (args, form, ctx) => {
    checkArity(args, form, 2, Infinity);
    return new RecordUpdate(ctx.expression(args[0]), fieldExpressions(args.slice(1), ctx));
  },
};
