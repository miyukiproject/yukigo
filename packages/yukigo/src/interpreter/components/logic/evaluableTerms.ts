import {
  ArithmeticBinaryOperation,
  ArithmeticUnaryOperation,
  ComparisonOperation,
  type Expression,
  LogicVariable,
  NumberPrimitive,
  AtomPrimitive,
} from "yukigo-ast";
import type { LogicSemantics } from "../../../utils/helpers.js";
import { YuAtom, YuNumber, type LogicTerm, type Substitution } from "../../primitives/index.js";
import { CompoundTerm, ConstantTerm } from "./LogicTerm.js";
import type { Scope } from "./LogicEngine.js";

type Evaluable = NonNullable<LogicSemantics["evaluable"]>;

const isUnary = (operator: string): boolean =>
  ["Round", "Absolute", "Ceil", "Floor", "Negation", "Sqrt", "ToString"].includes(operator);

/** The expression a constant denotes in arithmetic: a number, or an atom (which arithmetic rejects). */
const constantExpression = (term: ConstantTerm): Expression | undefined => {
  if (term.value instanceof YuNumber) {
    return new NumberPrimitive(term.value.value);
  }
  return term.value instanceof YuAtom ? new AtomPrimitive(term.value.name) : undefined;
};

/** The operation a compound of an evaluable functor denotes, its arguments already expressions. */
const operation = (operator: Evaluable extends ReadonlyMap<string, infer O> ? O : never, args: Expression[]): Expression => {
  const [left, right] = args;
  return isUnary(operator)
    ? new ArithmeticUnaryOperation(operator as never, left)
    : new ArithmeticBinaryOperation(operator as never, left, right);
};

/**
 * The expression a term denotes in arithmetic, or undefined when it denotes
 * none: a number, or a compound of an evaluable functor whose arguments all
 * denote one.
 */
const termExpression = (term: LogicTerm, evaluable: Evaluable): Expression | undefined => {
  if (term instanceof ConstantTerm) {
    return constantExpression(term);
  }
  if (!(term instanceof CompoundTerm)) {
    return undefined;
  }
  const operator = evaluable.get(`${term.functor}/${term.args.length}`);
  const args = term.args.map((arg) => termExpression(arg, evaluable));
  const denoted = args.filter((arg): arg is Expression => arg !== undefined);
  return operator === undefined || denoted.length < args.length ? undefined : operation(operator, denoted);
};

/** What a logic variable denotes in arithmetic: its arithmetic term's expression, or itself. */
const variableExpression = (
  node: LogicVariable,
  evaluable: Evaluable,
  substs: Substitution,
  scope?: Scope,
): Expression => {
  const term = scope?.get(node.identifier.value)?.instantiate(substs);
  const expression = term instanceof CompoundTerm ? termExpression(term, evaluable) : undefined;
  return expression ?? node;
};

/**
 * `expr` with each logic variable bound to an arithmetic term replaced by the
 * expression the term denotes, so that evaluating it evaluates the term:
 * after `X = 1+2`, `Y is X * 2` reads `(1+2) * 2`.
 */
export const expandEvaluableTerms = (
  expr: Expression,
  evaluable: Evaluable | undefined,
  substs: Substitution,
  scope?: Scope,
): Expression => {
  if (evaluable === undefined) {
    return expr;
  }
  const expand = (e: Expression): Expression => {
    if (e instanceof LogicVariable) {
      return variableExpression(e, evaluable, substs, scope);
    }
    if (e instanceof ArithmeticBinaryOperation) {
      return new ArithmeticBinaryOperation(e.operator, expand(e.left), expand(e.right), e.loc);
    }
    if (e instanceof ArithmeticUnaryOperation) {
      return new ArithmeticUnaryOperation(e.operator, expand(e.operand), e.loc);
    }
    return e instanceof ComparisonOperation
      ? new ComparisonOperation(e.operator, expand(e.left), expand(e.right), e.loc)
      : e;
  };
  return expand(expr);
};
