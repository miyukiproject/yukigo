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
  YuChar,
  YuNumber,
  YuString,
  type YuValue,
} from "yukigo";
import { identityHash } from "./format.js";
import { javaThrow, type Natives, nil, number, step, text, textOf, truth } from "./support.js";

const nullPointer = (ctx: RuntimeContext, what: string): ExecutionCommand =>
  javaThrow(ctx, "NullPointerException", `Cannot ${what} because the value is null`);

/** The names a value answers to in `instanceof`: its classes and interfaces. */
const typeNames = (value: YuValue, ctx: RuntimeContext): string[] => {
  if (isRuntimeObject(value)) {
    return ctx.objRuntime.getResolutionChain(value).flatMap((e) => (isRuntimeClass(e) ? [e.identifier] : []));
  }
  const primitives: Array<[(v: YuValue) => boolean, string[]]> = [
    [(v) => v instanceof YuString, ["String", "CharSequence", "Comparable"]],
    [(v) => v instanceof YuChar, ["Character", "Comparable"]],
    [(v) => v instanceof YuNumber, ["Integer", "Long", "Double", "Float", "Short", "Byte", "Number", "Comparable"]],
    [(v) => v instanceof YuBoolean, ["Boolean"]],
    [(v) => v instanceof YuArray, []],
  ];
  return primitives.find(([matches]) => matches(value))?.[1] ?? [];
};

const isInstance = (value: YuValue, type: string, ctx: RuntimeContext): boolean =>
  !value.isNil && (type === "Object" || typeNames(value, ctx).includes(type) || (type.endsWith("[]") && value instanceof YuArray));

/** A reference cast: the value, if it is null or an instance of `type`, else a `ClassCastException`. */
export const checkCast = (value: YuValue, type: string, ctx: RuntimeContext): ExecutionCommand =>
  value.isNil || isInstance(value, type, ctx) || !ctx.isDefined(type.replace("[]", ""))
    ? step(value)
    : javaThrow(ctx, "ClassCastException", `class ${isRuntimeObject(value) ? value.className : value.kind} cannot be cast to class ${type}`);

export const objectIntrinsics: Natives = {
  "#instanceOf": (_self, [value, type], ctx) => truth(isInstance(value, textOf(type), ctx)),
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
