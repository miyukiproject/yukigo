/** `Character`, `Number` and `Boolean`: chars are core chars, and boxed numbers are numbers. */
import { YuBoolean, YuChar, YuNumber } from "yukigo";
import { valueOf } from "./format.js";
import { char, type Natives, number, numberOf, step, text, textOf, truth, typedNumber } from "./support.js";

const test = (pattern: RegExp): Natives[string] => (_self, [c]) => truth(pattern.test(textOf(c)));

const sameNumber = (a: unknown, b: unknown): boolean =>
  a instanceof YuNumber && b instanceof YuNumber && a.value === b.value;

export const characterNatives: Natives = {
  "Character.isDigit/1": test(/^\d$/),
  "Character.isLetter/1": test(/^\p{L}$/u),
  "Character.isLetterOrDigit/1": test(/^[\p{L}\d]$/u),
  "Character.isUpperCase/1": test(/^\p{Lu}$/u),
  "Character.isLowerCase/1": test(/^\p{Ll}$/u),
  "Character.isWhitespace/1": test(/^\s$/),
  "Character.toUpperCase/1": (_self, [c]) => char(textOf(c).toUpperCase()),
  "Character.toLowerCase/1": (_self, [c]) => char(textOf(c).toLowerCase()),
  "Character.getNumericValue/1": (_self, [c]) => number(Number.parseInt(textOf(c), 36)),
  "Character.toString/1": (_self, [c]) => text(textOf(c)),
  "Character.equals/1": (self, [other]) => truth(other instanceof YuChar && textOf(self) === other.value),
  "Character.compareTo/1": (self, [other]) => number(textOf(self).charCodeAt(0) - textOf(other).charCodeAt(0)),
  "Character.hashCode/0": (self) => number(textOf(self).charCodeAt(0)),
  "Character.toString/0": (self) => text(textOf(self)),
  "Character.charValue/0": (self) => step(self),
  "Number.equals/1": (self, [other]) => truth(sameNumber(self, other)),
  "Number.compareTo/1": (self, [other]) => number(Math.sign(numberOf(self) - numberOf(other))),
  "Number.intValue/0": (self) => number(Math.trunc(numberOf(self)) | 0),
  "Number.longValue/0": (self, _args, ctx) => typedNumber(ctx, self instanceof YuNumber && self.domain.integral ? self.raw : Math.trunc(numberOf(self)), "long"),
  "Number.doubleValue/0": (self, _args, ctx) => typedNumber(ctx, numberOf(self), "double"),
  "Number.hashCode/0": (self) => number(Math.trunc(numberOf(self)) | 0),
  "Number.toString/0": (self, _args, ctx) => valueOf(self, ctx),
  "Boolean.equals/1": (self, [other]) => truth(other instanceof YuBoolean && (self as YuBoolean).value === other.value),
  "Boolean.booleanValue/0": (self) => step(self),
  "Boolean.toString/0": (self) => text(String((self as YuBoolean).value)),
  "Boolean.hashCode/0": (self) => number((self as YuBoolean).value ? 1231 : 1237),
  "Boolean.parseBoolean/1": (_self, [s]) => truth(textOf(s).toLowerCase() === "true"),
};
