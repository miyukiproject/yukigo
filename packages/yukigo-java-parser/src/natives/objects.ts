/**
 * Fields of other objects, type tests, identity and output. The core has no
 * node to read or write a field of a given object, nor `instanceof`.
 */
import {
  type ExecutionCommand,
  isRuntimeClass,
  isRuntimeObject,
  type NativeExtension,
  type RuntimeContext,
  type RuntimeObject,
  YuArray,
  YuBoolean,
  YuNumber,
  YuString,
  type YuValue,
} from "yukigo";
import { identityHash } from "./format.js";
import { javaThrow, type Natives, nil, number, step, text, textOf, truth } from "./support.js";

const nullPointer = (ctx: RuntimeContext, what: string): ExecutionCommand =>
  javaThrow(ctx, "NullPointerException", `Cannot ${what} because the value is null`);

/** A native whose first argument must be an object: null throws `NullPointerException`. */
const onObject = (what: string, body: (o: RuntimeObject, args: YuValue[], ctx: RuntimeContext) => ExecutionCommand): NativeExtension =>
  (_self, [target, ...args], ctx) =>
    isRuntimeObject(target) ? body(target, args, ctx) : nullPointer(ctx, what);

/** The names a value answers to in `instanceof`: its classes and interfaces. */
const typeNames = (value: YuValue, ctx: RuntimeContext): string[] => {
  if (isRuntimeObject(value)) {
    return ctx.objRuntime.getResolutionChain(value).flatMap((e) => (isRuntimeClass(e) ? [e.identifier] : []));
  }
  const primitives: Array<[(v: YuValue) => boolean, string[]]> = [
    [(v) => v instanceof YuString, ["String", "Character", "CharSequence", "Comparable"]],
    [(v) => v instanceof YuNumber, ["Integer", "Long", "Double", "Float", "Short", "Byte", "Number", "Comparable"]],
    [(v) => v instanceof YuBoolean, ["Boolean"]],
    [(v) => v instanceof YuArray, []],
  ];
  return primitives.find(([matches]) => matches(value))?.[1] ?? [];
};

const isInstance = (value: YuValue, type: string, ctx: RuntimeContext): boolean =>
  !value.isNil && (type === "Object" || typeNames(value, ctx).includes(type) || (type.endsWith("[]") && value instanceof YuArray));

export const objectIntrinsics: Natives = {
  "#getField": onObject("read a field", (o, [name]) => step(o.getField(textOf(name)))),
  "#setField": onObject("assign a field", (o, [name, value]) => {
    o.setField(textOf(name), value);
    return step(value);
  }),
  "#instanceOf": (_self, [value, type], ctx) => truth(isInstance(value, textOf(type), ctx)),
  "#checkcast": (_self, [value, type], ctx) =>
    value.isNil || isInstance(value, textOf(type), ctx) || !ctx.isDefined(textOf(type).replace("[]", ""))
      ? step(value)
      : javaThrow(ctx, "ClassCastException", `class ${isRuntimeObject(value) ? value.className : value.kind} cannot be cast to class ${textOf(type)}`),
  "#refEq": (_self, [a, b]) => truth(a === b || (a.isNil && b.isNil)),
  "#println": (_self, [line]) => print(`${textOf(line)}\n`),
  "#print": (_self, [line]) => print(textOf(line)),
};

interface Stdout {
  write(text: string): unknown;
}

interface Host {
  process?: { stdout?: Stdout };
  console?: { log(text: string): void };
}

const host = globalThis as Host;

/** Writes to standard output, as `System.out` does: Node's, or a browser's console. */
const print = (line: string): ExecutionCommand => {
  const stdout = host.process?.stdout;
  if (stdout === undefined) {
    host.console?.log(line);
  } else {
    stdout.write(line);
  }
  return step(nil());
};

export const objectNatives: Natives = {
  "Object.hashCode/0": (self) => number(identityHash(self)),
  "Object.toString/0": (self) => text(`${isRuntimeObject(self) ? self.className : self.kind}@${identityHash(self).toString(16)}`),
  "Throwable.toString/0": onSelf((self) => {
    const message = self.fields.get("message");
    return text(message instanceof YuString ? `${self.className}: ${message.value}` : self.className);
  }),
};

function onSelf(body: (self: RuntimeObject) => ExecutionCommand): NativeExtension {
  return (self, _args, ctx) => (isRuntimeObject(self) ? body(self) : nullPointer(ctx, "use this"));
}
