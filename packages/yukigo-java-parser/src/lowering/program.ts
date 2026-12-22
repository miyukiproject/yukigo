/** A compilation unit as a yukigo program: its classes, then their static state, its tests and its entry point. */
import { type AST, EntryPoint, ListPrimitive } from "yukigo-ast";
import type { ClassDecl, MethodDecl, Unit } from "../parser/syntax.js";
import { send, seq, sym } from "./builders.js";
import { classInfo, type ClassTable, hasModifier } from "./classTable.js";
import { lowerClass } from "./classes.js";
import { expandEnums } from "./enums.js";
import { isTestClass, testGroupOf } from "./junit.js";

/** Every class of the unit, member classes included, each with the class it is declared in. */
const classesOf = (types: ClassDecl[], enclosing?: string): Array<[ClassDecl, string | undefined]> =>
  types.flatMap((t): Array<[ClassDecl, string | undefined]> => [
    [t, enclosing],
    ...classesOf(t.members.filter((m): m is ClassDecl => m.kind === "Class"), t.name),
  ]);

/** `public static void main(String[] args)` (or `String... args`). */
const isMain = (member: ClassDecl["members"][number]): member is MethodDecl =>
  member.kind === "Method" &&
  member.name === "main" &&
  hasModifier(member.modifiers, "static") &&
  member.params.length === 1 &&
  member.params[0].type.name === "String" &&
  (member.params[0].type.dims === 1 || member.params[0].varargs);

/**
 * The entry point: a call to the `main` of the unit's public class, or of the
 * first class that declares one, with no arguments.
 */
const entryPointOf = (types: ClassDecl[]): EntryPoint[] => {
  const withMain = types.filter((t) => t.members.some(isMain));
  const chosen = withMain.find((c) => hasModifier(c.modifiers, "public")) ?? withMain.at(0);
  if (chosen === undefined) {
    return [];
  }
  const call = send(sym(chosen.name, chosen.line), "main", [new ListPrimitive([])], chosen.line);
  return [new EntryPoint(sym("main", chosen.line), seq([call], chosen.line))];
};

export const lowerUnit = (unit: Unit, table: ClassTable): AST => {
  const types = expandEnums(unit.types);
  for (const [decl, enclosing] of classesOf(types)) {
    table.register(classInfo(decl, enclosing));
  }
  const classes = types.map((t) => lowerClass(t, table));
  const tests = types.filter(isTestClass).map(testGroupOf);
  return [
    ...classes.flatMap((c) => c.declarations),
    ...tests,
    ...entryPointOf(types),
  ];
};
