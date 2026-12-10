/** A compilation unit as a yukigo program: its classes, then their static state, then its tests. */
import type { AST } from "yukigo-ast";
import type { ClassDecl, TypeDecl, Unit } from "../parser/syntax.js";
import { classInfo, type ClassTable } from "./classTable.js";
import { lowerClass } from "./classes.js";
import { JavaUnsupported } from "./context.js";
import { isTestClass, testGroupOf } from "./junit.js";

const classesOf = (types: TypeDecl[]): ClassDecl[] =>
  types.flatMap((t) => {
    if (t.kind === "Enum") {
      throw new JavaUnsupported("enums", t.line);
    }
    return [t, ...classesOf(t.members.filter((m): m is ClassDecl => m.kind === "Class"))];
  });

export const lowerUnit = (unit: Unit, table: ClassTable): AST => {
  for (const decl of classesOf(unit.types)) {
    table.register(classInfo(decl));
  }
  const classes = unit.types.map((t) => lowerClass(t as ClassDecl, table));
  const tests = unit.types.filter((t): t is ClassDecl => t.kind === "Class" && isTestClass(t)).map(testGroupOf);
  return [...classes.flatMap((c) => c.declarations), ...classes.flatMap((c) => c.statics), ...tests];
};
