/** Forms for functions, bindings, control flow and operators. */
import {
  ArithmeticBinaryOperation,
  AssignOperation,
  BitwiseBinaryOperation,
  type BitwiseBinaryOperator,
  BitwiseUnaryOperation,
  type ArithmeticBinaryOperator,
  Assignment,
  Call,
  Catch,
  ConsExpression,
  ComparisonOperation,
  type ComparisonOperatorType,
  EntryPoint,
  Import,
  type ImportOptions,
  Equation,
  type Expression,
  Function,
  If,
  Lambda,
  ListPrimitive,
  ListUnaryOperation,
  TupleExpression,
  TypeCast,
  SetPrimitive,
  MapPrimitive,
  CharPrimitive,
  LogicalBinaryOperation,
  type LogicalBinaryOperator,
  LogicalUnaryOperation,
  Raise,
  RangeExpression,
  Return,
  Sequence,
  SimpleType,
  StringOperation,
  SymbolPrimitive,
  Try,
  TypePattern,
  UnguardedBody,
  Variable,
  VariablePattern,
} from "yukigo-ast";
import type { SExpr } from "../reader.js";
import {
  checkArity,
  emptySequence,
  fail,
  type Form,
  type FormContext,
  type ListExpr,
  optional,
  nativeEquation,
  numberLiteral,
  parameters,
  symbol,
  symbolName,
} from "../syntax.js";

/**
 * `(name (params...) body...)`, shared by functions and methods. The toy is a
 * Lisp: a body answers its last expression, which the equation names as its
 * return expression. A procedure (`answersLast` false) answers the unit value
 * unless it returns.
 */
export const equation = (
  args: SExpr[],
  form: ListExpr,
  ctx: FormContext,
  answersLast = true,
): Equation => {
  checkArity(args, form, 2, Infinity);
  const sequence = ctx.sequence(args.slice(2));
  const last = sequence.statements.at(-1);
  const returnExpr = answersLast && last !== undefined ? new Return(last as Expression) : undefined;
  return new Equation(parameters(args[1], ctx), new UnguardedBody(sequence), returnExpr);
};

interface TryClauses {
  catches: Catch[];
  ensure: Expression;
}

const CLAUSE_SHAPE =
  "Expected (catch name body...), (catch (name Type) body...) or (finally body...)";

/** Splits `(head rest...)` into the clause name and its arguments. */
const clauseParts = (clause: SExpr): [string, SExpr[]] =>
  clause.kind === "list" && clause.items.length > 0
    ? [symbolName(clause.items[0], "a clause name"), clause.items.slice(1)]
    : fail(CLAUSE_SHAPE, clause);

/** The names of `(names)`. */
const nameList = (expr: SExpr): SymbolPrimitive[] =>
  expr.kind === "list" ? expr.items.map((name) => symbol(name, "a name")) : fail("Expected (names)", expr);

/** The options of an `import` that take a value. */
const VALUED_IMPORT_OPTIONS: Readonly<Record<string, (options: ImportOptions, value: SExpr) => void>> = {
  ":as": (options, value) => {
    options.alias = symbol(value, "an alias");
  },
  ":only": (options, value) => {
    options.names = nameList(value);
  },
};

/** Reads the option at `i` into `options`; answers where the next one starts. */
const importOption = (options: ImportOptions, args: readonly SExpr[], i: number, form: SExpr): number => {
  const flag = symbolName(args[i], ":as, :only or :qualified");
  if (flag === ":qualified") {
    options.qualified = true;
    return i + 1;
  }
  const set = VALUED_IMPORT_OPTIONS[flag] ?? fail("Expected :as, :only or :qualified", args[i]);
  set(options, args[i + 1] ?? fail(`Expected a value after ${flag}`, form));
  return i + 2;
};

/** The options of an `import`: `:as A`, `:only (names)` and `:qualified`. */
const importOptions = (args: readonly SExpr[], form: SExpr): ImportOptions => {
  const options: ImportOptions = {};
  for (let i = 0; i < args.length; ) {
    i = importOption(options, args, i, form);
  }
  return options;
};

/** `name` catches anything; `(name Type)` only exceptions of that type. */
const catchPattern = (expr: SExpr): VariablePattern | TypePattern => {
  if (expr.kind !== "list") {
    return new VariablePattern(symbol(expr, "an exception name"));
  }
  if (expr.items.length !== 2) {
    return fail("Expected (name Type)", expr);
  }
  const [name, type] = expr.items;
  const variable = new VariablePattern(symbol(name, "an exception name"));
  return new TypePattern(new SimpleType(symbolName(type, "a type"), []), variable);
};

const addClause = (
  clauses: TryClauses,
  clause: SExpr,
  ctx: FormContext,
): void => {
  const [name, rest] = clauseParts(clause);
  if (name === "catch" && rest.length > 0) {
    const pattern = catchPattern(rest[0]);
    clauses.catches.push(new Catch([pattern], ctx.sequence(rest.slice(1))));
  } else if (name === "finally") {
    clauses.ensure = ctx.sequence(rest);
  } else {
    fail(CLAUSE_SHAPE, clause);
  }
};

const ARITHMETIC: Record<string, ArithmeticBinaryOperator> = {
  "+": "Plus",
  "-": "Minus",
  "*": "Multiply",
  "/": "Divide",
  "%": "Remainder",
  quot: "Quotient",
  rem: "Remainder",
  div: "FloorDivide",
  mod: "Modulo",
  "**": "Power",
};

const COMPARISON: Record<string, ComparisonOperatorType> = {
  "==": "Equal",
  "!=": "NotEqual",
  "===": "Same",
  "!==": "NotSame",
  "<": "LessThan",
  "<=": "LessOrEqualThan",
  ">": "GreaterThan",
  ">=": "GreaterOrEqualThan",
};

const LOGICAL: Record<string, LogicalBinaryOperator> = { and: "And", or: "Or" };

const BITWISE: Record<string, BitwiseBinaryOperator> = {
  "bit-and": "BitwiseAnd",
  "bit-or": "BitwiseOr",
  "bit-xor": "BitwiseXor",
  "<<": "BitwiseLeftShift",
  ">>": "BitwiseRightShift",
  ">>>": "BitwiseUnsignedRightShift",
};

type BinaryNode = new (
  operator: never,
  left: Expression,
  right: Expression,
) => Expression;

const binaryForms = (
  operators: Record<string, string>,
  Node: BinaryNode,
): Record<string, Form> =>
  Object.fromEntries(
    Object.entries(operators).map(([operator, kind]): [string, Form] => [
      operator,
      (args, form, ctx) => {
        checkArity(args, form, 2);
        const [left, right] = args.map((a) => ctx.expression(a));
        return new Node(kind as never, left, right);
      },
    ]),
  );

export const CORE_FORMS: Record<string, Form> = {
  seq: (args, _form, ctx) => ctx.sequence(args),
  assign: (args, form, ctx) => {
    checkArity(args, form, 2);
    const target = args[0].kind === "list" ? ctx.expression(args[0]) : symbol(args[0], "a variable name");
    return new AssignOperation("Assign", target, ctx.expression(args[1]));
  },
  block: (args, _form, ctx) => new Sequence(ctx.sequence(args).statements, undefined, true),
  fun: (args, form, ctx) =>
    new Function(symbol(args[0], "a function name"), [equation(args, form, ctx)]),
  "fun-cases": (args, form, ctx) => {
    checkArity(args, form, 2, Infinity);
    const name = symbol(args[0], "a function name");
    const cases = args.slice(1).map((item) =>
      item.kind === "list" ? equation([args[0], ...item.items], item, ctx) : fail("Expected a case ((params...) body...)", item),
    );
    return new Function(name, cases);
  },
  proc: (args, form, ctx) =>
    new Function(symbol(args[0], "a procedure name"), [equation(args, form, ctx, false)]),
  "native-fun": (args, form) =>
    new Function(symbol(args[0], "a function name"), [nativeEquation(args, form)]),
  lambda: (args, form, ctx) => {
    checkArity(args, form, 1, Infinity);
    return new Lambda(parameters(args[0], ctx), ctx.sequence(args.slice(1)));
  },
  call: (args, form, ctx) => {
    checkArity(args, form, 1, Infinity);
    const callee = symbol(args[0], "a function name");
    return new Call(callee, args.slice(1).map((a) => ctx.expression(a)));
  },
  var: (args, form, ctx) => {
    checkArity(args, form, 2);
    return new Variable(symbol(args[0], "a variable name"), ctx.expression(args[1]));
  },
  const: (args, form, ctx) => {
    checkArity(args, form, 2);
    const name = symbol(args[0], "a constant name");
    return new Variable(name, ctx.expression(args[1]), undefined, undefined, true);
  },
  set: (args, form, ctx) => {
    checkArity(args, form, 2);
    return new Assignment(symbol(args[0], "a variable name"), ctx.expression(args[1]));
  },
  if: (args, form, ctx) => {
    checkArity(args, form, 2, 3);
    const otherwise = optional(args, 2, ctx, emptySequence);
    return new If(ctx.expression(args[0]), ctx.expression(args[1]), otherwise);
  },
  // (import M [:as A] [:only (names)] [:qualified])
  import: (args, form) => {
    checkArity(args, form, 1, 6);
    return new Import(symbol(args[0], "a module name"), importOptions(args.slice(1), form));
  },
  main: (args, _form, ctx) => new EntryPoint(new SymbolPrimitive("main"), ctx.sequence(args)),
  range: (args, form, ctx) => {
    checkArity(args, form, 1, 2);
    const end = args.length > 1 ? ctx.expression(args[1]) : undefined;
    return new RangeExpression(ctx.expression(args[0]), end);
  },
  return: (args, form, ctx) => {
    checkArity(args, form, 0, 1);
    return args.length > 0 ? new Return(ctx.expression(args[0])) : new Return();
  },
  raise: (args, form, ctx) => {
    checkArity(args, form, 1);
    return new Raise(ctx.expression(args[0]));
  },
  try: (args, form, ctx) => {
    checkArity(args, form, 1, Infinity);
    const clauses: TryClauses = { catches: [], ensure: emptySequence() };
    args.slice(1).forEach((clause) => {
      addClause(clauses, clause, ctx);
    });
    return new Try(ctx.expression(args[0]), clauses.catches, clauses.ensure);
  },
  list: (args, _form, ctx) => new ListPrimitive(args.map((a) => ctx.expression(a))),
  size: (args, form, ctx) => {
    checkArity(args, form, 1);
    return new ListUnaryOperation("Size", ctx.expression(args[0]));
  },
  num: (args, form) => {
    checkArity(args, form, 2);
    const [type, value] = args;
    if (value.kind !== "number") {
      return fail("Expected a number literal", form);
    }
    return numberLiteral(value, symbol(type, "a numeric type").value);
  },
  cast: (args, form, ctx) => {
    checkArity(args, form, 2);
    return new TypeCast(ctx.expression(args[1]), new SimpleType(symbol(args[0], "a type").value, []));
  },
  "set-of": (args, _form, ctx) => new SetPrimitive(args.map((a) => ctx.expression(a))),
  "map-of": (args, form, ctx) =>
    new MapPrimitive(
      args.map((entry): [Expression, Expression] => {
        if (entry.kind !== "list" || entry.items.length !== 2) {
          return fail("Expected a (key value) entry", form);
        }
        return [ctx.expression(entry.items[0]), ctx.expression(entry.items[1])];
      }),
    ),
  tuple: (args, _form, ctx) => new TupleExpression(args.map((a) => ctx.expression(a))),
  char: (args, form) => {
    checkArity(args, form, 1);
    const [text] = args;
    if (text.kind !== "string" || text.value.length !== 1) {
      return fail("Expected a one-character string", form);
    }
    return new CharPrimitive(text.value);
  },
  "++": (args, form, ctx) => {
    checkArity(args, form, 2);
    return new StringOperation("Concat", ctx.expression(args[0]), ctx.expression(args[1]));
  },
  cons: (args, form, ctx) => {
    checkArity(args, form, 2);
    return new ConsExpression(ctx.expression(args[0]), ctx.expression(args[1]));
  },
  not: (args, form, ctx) => {
    checkArity(args, form, 1);
    return new LogicalUnaryOperation("Negation", ctx.expression(args[0]));
  },
  ...binaryForms(ARITHMETIC, ArithmeticBinaryOperation),
  ...binaryForms(COMPARISON, ComparisonOperation),
  ...binaryForms(LOGICAL, LogicalBinaryOperation),
  ...binaryForms(BITWISE, BitwiseBinaryOperation),
  "bit-not": (args, form, ctx) => {
    checkArity(args, form, 1);
    return new BitwiseUnaryOperation("BitwiseNot", ctx.expression(args[0]));
  },
};
