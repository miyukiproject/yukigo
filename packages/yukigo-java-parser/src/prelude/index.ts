/**
 * The prelude: the library classes, written in Java and lowered like any
 * program, and the intrinsics lowering calls, as functions with native bodies.
 */
import { type AST, Equation, Function, NativeBody, VariablePattern } from "yukigo-ast";
import { sym } from "../lowering/builders.js";
import type { ClassTable } from "../lowering/classTable.js";
import { lowerUnit } from "../lowering/program.js";
import { intrinsicArities } from "../natives/index.js";
import { parseUnit } from "../parser/parse.js";
import { exceptionsSource } from "./exceptions.js";
import { langSource } from "./lang.js";
import { textSource } from "./text.js";
import { functionSource } from "./function.js";
import { mapsSource } from "./maps.js";
import { utilSource } from "./util.js";
import { utilitiesSource } from "./utilities.js";

export const preludeSource = [langSource, textSource, exceptionsSource, functionSource, utilSource, mapsSource, utilitiesSource].join("\n");

const intrinsicFunction = (name: string, arity: number): Function => {
  const params = Array.from({ length: arity }, (_, i) => new VariablePattern(sym(`x${i}`)));
  return new Function(sym(name), [new Equation(params, new NativeBody(undefined, name))]);
};

/** Lowers the prelude, registering its classes in `table`. */
export const buildPrelude = (table: ClassTable): AST => [
  ...[...intrinsicArities].map(([name, arity]) => intrinsicFunction(name, arity)),
  ...lowerUnit(parseUnit(preludeSource), table),
];
