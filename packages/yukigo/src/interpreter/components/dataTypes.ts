/**
 * Algebraic data types: the values a `Record` declares (C13), built by its
 * constructors, read by its field selectors, and copied with a change.
 */
import {
  ConstructorPattern,
  type DataExpression,
  Equation,
  type FieldExpression,
  type Pattern,
  type Record as RecordNode,
  Return,
  Sequence,
  SymbolPrimitive,
  UnguardedBody,
  VariablePattern,
  WildcardPattern,
  DataExpression as DataExpressionNode,
  FieldExpression as FieldExpressionNode,
  type ASTNode,
} from "yukigo-ast";
import { InterpreterError } from "../errors.js";
import { raise } from "../utils.js";
import {
  type DataConstructor,
  RuntimeFunction,
  YuData,
  type YuValue,
} from "../primitives/index.js";
import { BindCommand, type ExecutionCommand, StepCommand } from "./kernel/commands.js";
import type { RuntimeContext } from "./RuntimeContext.js";

/**
 * The function of a constructor with fields. It keeps its constructor, so a
 * `DataExpression` naming it knows what to build.
 */
export class ConstructorFunction extends RuntimeFunction {
  constructor(
    public readonly ctor: DataConstructor,
    equations: RuntimeFunction["equations"],
    closure: RuntimeFunction["closure"],
  ) {
    super(ctor.fieldNames.length, equations, ctor.name, undefined, closure);
  }
}

/** The key a field has in a `DataExpression`: its name, or its position. */
const fieldKey = (ctor: DataConstructor, index: number): string =>
  ctor.fieldNames[index] ?? `#${index}`;

/** An equation answering `expression`, as a function body. */
const answering = (patterns: Pattern[], expression: ASTNode): Equation =>
  new Equation(patterns, new UnguardedBody(new Sequence([expression])), new Return(expression));

/** `C #0 #1 = C { #0 = #0, #1 = #1 }`, with the names for named fields. */
const constructorEquation = (ctor: DataConstructor): Equation => {
  const keys = ctor.fieldNames.map((_, index) => fieldKey(ctor, index));
  const fields = keys.map((key) => new FieldExpressionNode(new SymbolPrimitive(key), new SymbolPrimitive(key)));
  return answering(
    keys.map((key) => new VariablePattern(new SymbolPrimitive(key))),
    new DataExpressionNode(new SymbolPrimitive(ctor.name), fields),
  );
};

/** The value a constructor's name stands for: itself if nullary, else the function that builds one. */
const constructorValue = (ctor: DataConstructor, ctx: RuntimeContext): YuValue =>
  ctor.fieldNames.length === 0
    ? new YuData(ctor, [])
    : new ConstructorFunction(ctor, [constructorEquation(ctor)], ctx.env);

/** `field (C _ x _) = x`, for each constructor with the field. */
const selectorEquations = (field: string, ctors: readonly DataConstructor[]): Equation[] =>
  ctors
    .filter((ctor) => ctor.fieldNames.includes(field))
    .map((ctor) => {
      const args = ctor.fieldNames.map((name) =>
        name === field ? new VariablePattern(new SymbolPrimitive(field)) : new WildcardPattern(),
      );
      return answering([new ConstructorPattern(new SymbolPrimitive(ctor.name), args)], new SymbolPrimitive(field));
    });

/** The constructors a `Record` declares, in order. */
export const recordConstructors = (node: RecordNode): DataConstructor[] =>
  node.contents.map((constructor, index) => ({
    name: constructor.name.value,
    typeName: node.name.value,
    index,
    fieldNames: constructor.fields.map((field) => field.name?.value),
  }));

/** Defines each constructor of a `Record`, and a selector for each named field. */
export const defineRecord = (node: RecordNode, ctx: RuntimeContext): void => {
  const ctors = recordConstructors(node);
  for (const ctor of ctors) {
    ctx.define(ctor.name, constructorValue(ctor, ctx));
  }
  const fields = new Set(ctors.flatMap((ctor) => ctor.fieldNames.filter((name) => name !== undefined)));
  for (const field of fields) {
    ctx.define(field, new RuntimeFunction(1, selectorEquations(field, ctors), field, undefined, ctx.env));
  }
};

const dataError = (message: string): InterpreterError => new InterpreterError("Data", message);

/** The constructor a name stands for, if it is one. */
const constructorNamed = (name: string, ctx: RuntimeContext): DataConstructor | undefined => {
  const value = ctx.lookup(name);
  return value instanceof ConstructorFunction || value instanceof YuData ? value.ctor : undefined;
};

/** A value of `ctor` being built: the fields given so far, by position. */
interface DataBuild {
  ctor: DataConstructor;
  fields: Array<YuValue | undefined>;
}

/** Evaluates each field expression into the build's fields, at its position. */
const evaluateFields = (
  build: DataBuild,
  contents: readonly FieldExpression[],
  evaluate: (node: ASTNode) => ExecutionCommand,
  then: () => ExecutionCommand,
): ExecutionCommand => {
  const { ctor, fields } = build;
  const next = (index: number): ExecutionCommand => {
    if (index >= contents.length) {
      return then();
    }
    const field = contents[index];
    const position = ctor.fieldNames.findIndex((_, i) => fieldKey(ctor, i) === field.name.value);
    if (position < 0) {
      return raise(dataError(`Constructor ${ctor.name} has no field '${field.name.value}'`));
    }
    return new BindCommand(evaluate(field.expression), (value) => {
      fields[position] = value;
      return next(index + 1);
    });
  };
  return next(0);
};

/** `C { field = e... }`: a value of `C` with every field given by name. */
export const buildData = (
  node: DataExpression,
  ctx: RuntimeContext,
  evaluate: (node: ASTNode) => ExecutionCommand,
): ExecutionCommand => {
  const ctor = constructorNamed(node.name.value, ctx);
  if (ctor === undefined) {
    return raise(dataError(`'${node.name.value}' is not a data constructor`));
  }
  const fields: Array<YuValue | undefined> = ctor.fieldNames.map(() => undefined);
  return evaluateFields({ ctor, fields }, node.contents, evaluate, () => {
    const missing = fields.findIndex((value) => value === undefined);
    if (missing >= 0) {
      return raise(dataError(`Constructor ${ctor.name} is missing field '${fieldKey(ctor, missing)}'`));
    }
    return new StepCommand(new YuData(ctor, fields as YuValue[]));
  });
};

/** `value { field = e... }`: a copy of a data value with the given fields changed. */
export const updateData = (
  value: YuValue,
  contents: readonly FieldExpression[],
  evaluate: (node: ASTNode) => ExecutionCommand,
): ExecutionCommand => {
  if (!(value instanceof YuData)) {
    return raise(dataError(`Only a data value can be copied with changed fields, not ${value.toString()}`));
  }
  const fields: Array<YuValue | undefined> = [...value.fields];
  return evaluateFields({ ctor: value.ctor, fields }, contents, evaluate, () =>
    new StepCommand(new YuData(value.ctor, fields as YuValue[])),
  );
};
