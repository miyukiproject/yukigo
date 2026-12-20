import type { LogicTerm, Substitution } from "../../primitives/index.js";
import { CompoundTerm, ConsTerm, ConstantTerm, ListTerm, VariableTerm } from "./LogicTerm.js";

/**
 * A term as its functor and arguments, so that a list and the cons that
 * builds it compare alike: `[a, b]` is `'.'(a, '.'(b, []))`.
 */
const shape = (term: LogicTerm): { functor: string; args: LogicTerm[] } | undefined => {
  if (term instanceof CompoundTerm) {
    return { functor: `${term.functor}/${term.args.length}`, args: term.args };
  }
  if (term instanceof ConsTerm) {
    return { functor: "./2", args: [term.head, term.tail] };
  }
  if (term instanceof ListTerm) {
    const [head, ...tail] = term.elements;
    return term.elements.length === 0 ? { functor: "[]/0", args: [] } : { functor: "./2", args: [head, new ListTerm(tail)] };
  }
  return undefined;
};

/** Whether two constants are the same value: same type (an integer is not a float) and same text. */
const sameConstant = (a: ConstantTerm, b: ConstantTerm): boolean =>
  a.value.getType() === b.value.getType() && a.value.toString() === b.value.toString();

type Pairing = (x: VariableTerm, y: VariableTerm) => boolean;

/**
 * Whether two terms are equal once the variables of `a` are renamed by
 * `pair`, which says whether a variable of `a` may stand for one of `b`.
 */
const compareTerms = (a: LogicTerm, b: LogicTerm, substs: Substitution, pair: Pairing): boolean => {
  const x = a.resolve(substs);
  const y = b.resolve(substs);
  return compareLeaves(x, y, pair) ?? sameShape(x, y, substs, pair);
};

/**
 * With `x` a variable or a constant, whether `y` is the same; otherwise
 * undefined. A compound `x` against a leaf `y` fails in `sameShape`.
 */
const compareLeaves = (x: LogicTerm, y: LogicTerm, pair: Pairing): boolean | undefined => {
  if (x instanceof VariableTerm) {
    return y instanceof VariableTerm && pair(x, y);
  }
  if (x instanceof ConstantTerm) {
    return y instanceof ConstantTerm && sameConstant(x, y);
  }
  return undefined;
};

/** Whether two compound terms have the same functor and their arguments compare alike. */
const sameShape = (x: LogicTerm, y: LogicTerm, substs: Substitution, pair: Pairing): boolean => {
  const sx = shape(x);
  const sy = shape(y);
  if (sx === undefined || sy === undefined) {
    return false;
  }
  return sx.functor === sy.functor && sx.args.every((arg, i) => compareTerms(arg, sy.args[i], substs, pair));
};

/** `A == B`: the same term, a variable only to itself. Binds nothing. */
export const identical = (a: LogicTerm, b: LogicTerm, substs: Substitution): boolean =>
  compareTerms(a, b, substs, (x, y) => x.id === y.id);

/** `A =@= B`: the same term up to a one-to-one renaming of variables. Binds nothing. */
export const variant = (a: LogicTerm, b: LogicTerm, substs: Substitution): boolean => {
  const forward = new Map<number, number>();
  const backward = new Map<number, number>();
  return compareTerms(a, b, substs, (x, y) => {
    const mappedX = forward.get(x.id);
    const mappedY = backward.get(y.id);
    if (mappedX === undefined && mappedY === undefined) {
      forward.set(x.id, y.id);
      backward.set(y.id, x.id);
      return true;
    }
    return mappedX === y.id && mappedY === x.id;
  });
};
