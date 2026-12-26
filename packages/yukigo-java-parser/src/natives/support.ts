/** What the natives share: building values, reading arguments and throwing Java exceptions. */
import {
  type ExecutionCommand,
  isRuntimeClass,
  type NativeExtension,
  type Raw,
  RaiseCommand,
  type RuntimeClass,
  type RuntimeContext,
  RuntimeObject,
  StepCommand,
  YuBoolean,
  YuChar,
  YuNil,
  YuNumber,
  YuString,
  type YuValue,
} from "yukigo";

export type Natives = Record<string, NativeExtension>;

export const step = (value: YuValue): ExecutionCommand => new StepCommand(value);
export const number = (value: number): ExecutionCommand => step(new YuNumber(value));
export const text = (value: string): ExecutionCommand => step(new YuString(value));
/** A Java `char`: a char value of its own (core C4). */
export const char = (value: string): ExecutionCommand => step(new YuChar(value));
export const truth = (value: boolean): ExecutionCommand => step(new YuBoolean(value));
export const nil = (): YuValue => YuNil.getInstance();

/** A number argument; anything else counts as 0, which Java's types rule out. */
export const numberOf = (value: YuValue | undefined): number => (value instanceof YuNumber ? value.value : 0);

/** A string argument, or a char, which the core represents as a one-character string. */
export const textOf = (value: YuValue | undefined): string =>
  value instanceof YuString || value instanceof YuChar ? value.value : "";

const globalClass = (ctx: RuntimeContext, name: string): RuntimeClass | undefined => {
  const value = ctx.globalEnv().head.get(name);
  return value !== undefined && isRuntimeClass(value) ? value : undefined;
};

/** The fields an instance of `cls` has, its superclasses' included, all unset. */
const fieldsOf = (cls: RuntimeClass, ctx: RuntimeContext): Map<string, YuValue> => {
  const parent = cls.superclass === undefined ? undefined : globalClass(ctx, cls.superclass);
  const fields = parent === undefined ? new Map<string, YuValue>() : fieldsOf(parent, ctx);
  for (const name of cls.fields.keys()) {
    fields.set(name, nil());
  }
  return fields;
};

/**
 * An exception of the prelude with its message, built without running its
 * constructor: an error of the core must become one synchronously.
 */
export const javaException = (ctx: RuntimeContext, className: string, message: string): YuValue => {
  const cls = globalClass(ctx, className);
  if (cls === undefined) {
    return new YuString(`${className}: ${message}`);
  }
  const exception = new RuntimeObject(className, className, fieldsOf(cls, ctx), new Map());
  exception.fields.set("message", new YuString(message));
  return exception;
};

export const javaThrow = (ctx: RuntimeContext, className: string, message: string): ExecutionCommand =>
  new RaiseCommand(javaException(ctx, className, message));

/** A number of the Java type `type`, wrapped to its width. */
export const typedNumber = (ctx: RuntimeContext, value: Raw, type: string): ExecutionCommand => step(ctx.number(value, type));

/** A native that maps numbers to a `double`. */
export const doubles = (f: (...values: number[]) => number): NativeExtension => (_self, args, ctx) =>
  typedNumber(ctx, f(...args.map(numberOf)), "double");

/** A native that maps numbers to a number. */
export const numeric = (f: (...values: number[]) => number): NativeExtension => (_self, args) =>
  number(f(...args.map(numberOf)));
