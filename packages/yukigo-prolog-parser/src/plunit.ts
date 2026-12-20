/**
 * Turns plunit test options into the test body, so the core only needs one
 * rule: a test whose body is a goal passes when the goal has a solution.
 */
import {
  type ASTNode,
  ComparisonOperation,
  type ComparisonOperatorType,
  Exist,
  type Expression,
  Findall,
  FunctorPattern,
  ListPattern,
  ListPrimitive,
  LiteralPattern,
  LogicConstraint,
  Not,
  type Pattern,
  Sequence,
  StringPrimitive,
  SymbolPrimitive,
  AtomPrimitive,
  LogicVariable,
  Test,
  VariablePattern,
} from "yukigo-ast";

const COMPARISONS: Record<string, ComparisonOperatorType> = {
  "==": "Same",
  "\\==": "NotSame",
  "=:=": "Equal",
  "=\\=": "NotEqual",
  "<": "LessThan",
  "=<": "LessOrEqualThan",
  ">": "GreaterThan",
  ">=": "GreaterOrEqualThan",
};

/** Solutions of a `set` test, under a name no user variable takes. */
const SOLUTIONS = "PlunitSolutions__";
/** Std predicate: same values, ignoring order and repetitions. */
const SET_EQUAL = "plunit_set_equal";

const comparisonOf = (option: Pattern): FunctorPattern | undefined =>
  option instanceof FunctorPattern &&
  option.identifier.value in COMPARISONS &&
  option.args.length === 2
    ? option
    : undefined;

const isAtom = (option: Pattern, name: string): boolean =>
  option instanceof LiteralPattern &&
  option.name instanceof AtomPrimitive &&
  option.name.value === name;

/** A pattern written as an option, read back as the term it denotes. */
const termOf = (pattern: Pattern): Expression => {
  if (pattern instanceof VariablePattern) {
    return new LogicVariable(pattern.name);
  }
  if (pattern instanceof LiteralPattern) {
    return pattern.name;
  }
  if (pattern instanceof ListPattern) {
    return new ListPrimitive(pattern.elements.map(termOf));
  }
  throw new Error(`Unsupported term in a test option: ${pattern.toString()}`);
};

/** A pattern written as an option, read back as a goal. */
const goalOf = (pattern: Pattern): Expression => {
  const comparison = comparisonOf(pattern);
  if (comparison !== undefined) {
    const [left, right] = comparison.args.map(termOf);
    const operator = COMPARISONS[comparison.identifier.value];
    return new LogicConstraint(new ComparisonOperation(operator, left, right));
  }
  if (pattern instanceof FunctorPattern) {
    return new Exist(pattern.identifier, pattern.args);
  }
  throw new Error(`Unsupported goal in a test option: ${pattern.toString()}`);
};

/** `set(V == L)`: every solution for V, compared with L as a set. */
const setGoals = (body: Expression[], spec: Pattern): Expression[] => {
  // Some guides write `set(V = L)`; SWI accepts only `==`, but both mean the same here.
  const isSpec =
    spec instanceof FunctorPattern &&
    ["==", "="].includes(spec.identifier.value) &&
    spec.args.length === 2;
  if (!isSpec) {
    throw new Error(`Expected set(Var == List), got set(${spec.toString()})`);
  }
  const [template, expected] = spec.args;
  const solutions = new VariablePattern(new SymbolPrimitive(SOLUTIONS));
  return [
    new Findall(template, new Sequence(body), solutions),
    new Exist(new SymbolPrimitive(SET_EQUAL), [solutions, expected]),
  ];
};

type Lowering = (body: Expression[]) => Expression[];

/** Options written as a functor of one argument, given that argument. */
const FUNCTOR_OPTIONS: Partial<Record<string, (arg: Pattern) => Lowering>> = {
  true: (condition) => (body) => [...body, goalOf(condition)],
  set: (spec) => (body) => setGoals(body, spec),
};

const functorLowering = (option: Pattern): Lowering | undefined =>
  option instanceof FunctorPattern && option.args.length === 1
    ? FUNCTOR_OPTIONS[option.identifier.value]?.(option.args[0])
    : undefined;

/** How an option changes the body; `nondet` and unknown options leave it as is. */
const loweringOf = (option: Pattern): Lowering | undefined => {
  if (isAtom(option, "fail")) {
    return (body) => [new Not(new Sequence(body))];
  }
  // `Var == Value` is short for `true(Var == Value)`.
  if (comparisonOf(option) !== undefined) {
    return (body) => [...body, goalOf(option)];
  }
  return functorLowering(option);
};

const applyOption = (body: Expression[], option: Pattern): Expression[] => {
  if (option instanceof ListPattern) {
    return option.elements.reduce(applyOption, body);
  }
  const lowering = loweringOf(option);
  return lowering === undefined ? body : lowering(body);
};

/** An atom names the test with its text. */
const nameOf = (name: Expression): Expression =>
  name instanceof AtomPrimitive ? new StringPrimitive(name.value) : name;

export const lowerTest = (test: Test): Test => {
  const statements: Expression[] = [...test.body.statements];
  const body = test.args.reduce(applyOption, statements);
  return new Test(nameOf(test.name), new Sequence(body), test.args, test.loc);
};

export const lowerTests = (nodes: ASTNode[]): ASTNode[] =>
  nodes.map((node) => (node instanceof Test ? lowerTest(node) : node));
