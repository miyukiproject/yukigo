/** A compilation unit as a yukigo program: its classes, then their static state, its tests and its entry point. */
import { type AST, EntryPoint, ListPrimitive } from "yukigo-ast";
import type { ClassDecl, MethodDecl, TypeDecl, Unit } from "../parser/syntax.js";
import { send, seq, sym } from "./builders.js";
import { classInfo, type ClassTable, hasModifier } from "./classTable.js";
import { lowerClass } from "./classes.js";
import { JavaUnsupported } from "./context.js";
import { isTestClass, testGroupOf } from "./junit.js";

/** Every class of the unit, member classes included, each with the class it is declared in. */
const classesOf = (types: TypeDecl[], enclosing?: string): Array<[ClassDecl, string | undefined]> =>
  types.flatMap((t): Array<[ClassDecl, string | undefined]> => {
    if (t.kind === "Enum") {
      throw new JavaUnsupported("enums", t.line);
    }
    return [[t, enclosing], ...classesOf(t.members.filter((m): m is ClassDecl => m.kind === "Class"), t.name)];
  });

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
const entryPointOf = (unit: Unit): EntryPoint[] => {
  const withMain = unit.types.filter((t): t is ClassDecl => t.kind === "Class" && t.members.some(isMain));
  const chosen = withMain.find((c) => hasModifier(c.modifiers, "public")) ?? withMain.at(0);
  if (chosen === undefined) {
    return [];
  }
  const call = send(sym(chosen.name, chosen.line), "main", [new ListPrimitive([])], chosen.line);
  return [new EntryPoint(sym("main", chosen.line), seq([call], chosen.line))];
};

export const lowerUnit = (unit: Unit, table: ClassTable): AST => {
  for (const [decl, enclosing] of classesOf(unit.types)) {
    table.register(classInfo(decl, enclosing));
  }
  const classes = unit.types.map((t) => lowerClass(t as ClassDecl, table));
  const tests = unit.types.filter((t): t is ClassDecl => t.kind === "Class" && isTestClass(t)).map(testGroupOf);
  return [
    ...classes.flatMap((c) => c.declarations),
    ...tests,
    ...entryPointOf(unit),
  ];
};
