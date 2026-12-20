/** The methods of `String`: a string receives them through the `String` class of the prelude. */
import { isRuntimeObject, type NativeExtension, YuArray, YuChar, YuString } from "yukigo";
import { char, javaThrow, type Natives, number, numberOf, step, text, textOf, truth } from "./support.js";

type StringOp = (self: string, ...args: string[]) => string | number | boolean;

/** A native over the receiver's text and its arguments' texts. */
const over = (op: StringOp): NativeExtension => (self, args) => {
  const result = op(textOf(self), ...args.map(textOf));
  if (typeof result === "string") {
    return text(result);
  }
  return typeof result === "number" ? number(result) : truth(result);
};

const outOfBounds = (begin: number, end: number, length: number): boolean => begin < 0 || end > length || begin > end;

const substring: NativeExtension = (self, args, ctx) => {
  const source = textOf(self);
  const [begin, end] = [numberOf(args[0]), args.length > 1 ? numberOf(args[1]) : source.length];
  return outOfBounds(begin, end, source.length)
    ? javaThrow(ctx, "StringIndexOutOfBoundsException", `begin ${begin}, end ${end}, length ${source.length}`)
    : text(source.slice(begin, end));
};

const charAt: NativeExtension = (self, [index], ctx) => {
  const [source, i] = [textOf(self), numberOf(index)];
  return i < 0 || i >= source.length
    ? javaThrow(ctx, "StringIndexOutOfBoundsException", `Index ${i} out of bounds for length ${source.length}`)
    : char(source.charAt(i));
};

/** Java's `String.hashCode`: s[0]*31^(n-1) + ... + s[n-1], in 32 bits. */
const hashCode = (s: string): number => codeUnits(s).reduce((hash, c) => (Math.imul(hash, 31) + c.charCodeAt(0)) | 0, 0);

/** A string's chars, as Java counts them: UTF-16 code units. */
const codeUnits = (s: string): string[] => Array.from({ length: s.length }, (_, i) => s.charAt(i));

const compareTo = (a: string, b: string): number => {
  const index = codeUnits(a).findIndex((c, i) => c !== b.charAt(i));
  return index === -1 || index >= b.length ? a.length - b.length : a.charCodeAt(index) - b.charCodeAt(index);
};

const strings = (values: string[]): YuArray => new YuArray(values.map((v) => new YuString(v)));

/** `StringBuilder.reverse`, on the builder's `value` field. */
const reverseBuilder: NativeExtension = (self) => {
  if (isRuntimeObject(self)) {
    self.setField("value", new YuString(codeUnits(textOf(self.getField("value"))).reverse().join("")));
  }
  return step(self);
};

export const stringNatives: Natives = {
  "StringBuilder.reverse/0": reverseBuilder,
  "String.length/0": over((s) => s.length),
  "String.charAt/1": charAt,
  "String.isEmpty/0": over((s) => s.length === 0),
  "String.isBlank/0": over((s) => s.trim().length === 0),
  "String.substring/1": substring,
  "String.substring/2": substring,
  "String.indexOf/1": over((s, x) => s.indexOf(x)),
  "String.lastIndexOf/1": over((s, x) => s.lastIndexOf(x)),
  "String.contains/1": over((s, x) => s.includes(x)),
  "String.startsWith/1": over((s, x) => s.startsWith(x)),
  "String.endsWith/1": over((s, x) => s.endsWith(x)),
  "String.equals/1": (self, [other]) => truth(other instanceof YuString && textOf(self) === other.value),
  "String.equalsIgnoreCase/1": over((s, x) => s.toLowerCase() === x.toLowerCase()),
  "String.compareTo/1": over(compareTo),
  "String.toUpperCase/0": over((s) => s.toUpperCase()),
  "String.toLowerCase/0": over((s) => s.toLowerCase()),
  "String.trim/0": over((s) => s.trim()),
  "String.strip/0": over((s) => s.trim()),
  "String.concat/1": over((s, x) => s + x),
  "String.replace/2": over((s, a, b) => s.split(a).join(b)),
  "String.repeat/1": (self, [n]) => text(textOf(self).repeat(numberOf(n))),
  "String.hashCode/0": over(hashCode),
  "String.toString/0": (self) => step(self),
  "String.toCharArray/0": (self) => step(new YuArray(codeUnits(textOf(self)).map((c) => new YuChar(c)))),
  "String.split/1": (self, [regex]) => step(strings(textOf(self).split(new RegExp(textOf(regex))))),
};
