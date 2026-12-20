/**
 * Prolog's native predicates. Each gets the call's arguments as terms (an
 * unbound one is a `VariableTerm`) and answers its solutions: a list of
 * argument lists, which the engine unifies with the arguments.
 */
import {
  ConsTerm,
  ConstantTerm,
  ListTerm,
  type LogicTerm,
  type NativeExtension,
  type RuntimeContext,
  StepCommand,
  VariableTerm,
  YuArray,
  YuAtom,
  YuNumber,
  type YuValue,
  error,
  raise,
} from "yukigo";
import { Equation, NativeBody, Rule, SymbolPrimitive, VariablePattern } from "yukigo-ast";

type Solution = YuValue[];
type NativePredicate = (args: LogicTerm[], ctx: RuntimeContext) => Solution[];

const atom = (name: string): YuAtom => new YuAtom(name);
const list = (values: YuValue[]): YuArray => new YuArray(values);

const isVariable = (term: LogicTerm): boolean => term instanceof VariableTerm;

/** The text of a bound atom or number, or undefined. */
const textOf = (term: LogicTerm): string | undefined => {
  if (!(term instanceof ConstantTerm)) {
    return undefined;
  }
  const { value } = term;
  return value instanceof YuAtom || value instanceof YuNumber ? value.toString() : undefined;
};

/** The text of an argument a predicate needs bound, or an instantiation error. */
const needText = (term: LogicTerm, predicate: string): string => {
  const text = textOf(term);
  if (text === undefined) {
    throw new Error(`${predicate}: Arguments are not sufficiently instantiated`);
  }
  return text;
};

/** The elements of a proper list term, or undefined. */
const elementsOf = (term: LogicTerm): LogicTerm[] | undefined => {
  if (term instanceof ListTerm) {
    return term.elements;
  }
  if (term instanceof ConsTerm) {
    const tail = elementsOf(term.tail);
    return tail === undefined ? undefined : [term.head, ...tail];
  }
  return undefined;
};

/** Holds once, binding nothing, if `holds`. */
const test = (holds: boolean, args: LogicTerm[]): Solution[] => (holds ? [args] : []);

const atomLength: NativePredicate = ([a], ctx) => [[a, ctx.number(needText(a, "atom_length/2").length)]];

const atomChars: NativePredicate = ([a, chars]) => {
  if (!isVariable(a)) {
    return [[a, list(Array.from(needText(a, "atom_chars/2"), atom))]];
  }
  const elements = elementsOf(chars);
  if (elements === undefined) {
    throw new Error("atom_chars/2: Arguments are not sufficiently instantiated");
  }
  return [[atom(elements.map((c) => needText(c, "atom_chars/2")).join("")), chars]];
};

/** With the whole atom bound, every split of it; otherwise both parts joined. */
const atomConcat: NativePredicate = ([a, b, whole]) => {
  if (isVariable(whole)) {
    return [[a, b, atom(needText(a, "atom_concat/3") + needText(b, "atom_concat/3"))]];
  }
  const text = needText(whole, "atom_concat/3");
  return [...Array(text.length + 1).keys()].map((i) => [atom(text.slice(0, i)), atom(text.slice(i)), whole]);
};

const atomNumber: NativePredicate = ([a, n], ctx) => {
  if (isVariable(a)) {
    return [[atom(needText(n, "atom_number/2")), n]];
  }
  const text = needText(a, "atom_number/2");
  const number = Number(text);
  const type = /[.eE]/.test(text) ? "float" : "integer";
  return text.trim() === "" || Number.isNaN(number) ? [] : [[a, ctx.number(number, type)]];
};

const constantOf = (term: LogicTerm): YuValue | undefined =>
  term instanceof ConstantTerm ? term.value : undefined;

const numberOf = (term: LogicTerm): YuNumber | undefined => {
  const value = constantOf(term);
  return value instanceof YuNumber ? value : undefined;
};

const PREDICATES: ReadonlyMap<string, NativePredicate> = new Map<string, NativePredicate>([
  ["var/1", (args) => test(isVariable(args[0]), args)],
  ["nonvar/1", (args) => test(!isVariable(args[0]), args)],
  ["atom/1", (args) => test(constantOf(args[0]) instanceof YuAtom, args)],
  ["number/1", (args) => test(constantOf(args[0]) instanceof YuNumber, args)],
  ["integer/1", (args) => test(numberOf(args[0])?.domain.integral === true, args)],
  ["float/1", (args) => test(numberOf(args[0])?.domain.integral === false, args)],
  ["is_list/1", (args) => test(elementsOf(args[0]) !== undefined, args)],
  ["atom_length/2", atomLength],
  ["atom_chars/2", atomChars],
  ["atom_concat/3", atomConcat],
  ["atom_number/2", atomNumber],
]);

/** A native predicate as a `NativeExtension`: an error it throws is raised as a Prolog error. */
const asNative =
  (predicate: NativePredicate): NativeExtension =>
  (_self, args, ctx) => {
    try {
      return new StepCommand(list(predicate(args as LogicTerm[], ctx).map(list)));
    } catch (thrown) {
      return raise(error("Prolog", (thrown as Error).message));
    }
  };

/** The natives, keyed `name/arity` as their rules' bodies name them. */
export const NATIVE_PREDICATES: ReadonlyMap<string, NativeExtension> = new Map(
  [...PREDICATES].map(([key, predicate]) => [key, asNative(predicate)]),
);

/** The rule of a native predicate: a variable per argument and a native body. */
const nativeRule = (key: string): Rule => {
  const [name, arity] = [key.slice(0, key.lastIndexOf("/")), Number(key.slice(key.lastIndexOf("/") + 1))];
  const params = [...Array(arity).keys()].map((i) => new VariablePattern(new SymbolPrimitive(`A${i}`)));
  return new Rule(new SymbolPrimitive(name), [new Equation(params, new NativeBody(undefined, key))]);
};

/** The rules the prelude declares the natives with. */
export const nativeRules = (): Rule[] => [...PREDICATES.keys()].map(nativeRule);
