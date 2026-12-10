/**
 * JUnit test classes. Each `@Test` method becomes a yukigo `Test` that does
 * what JUnit does: a new instance of the class, its `@BeforeEach` methods,
 * the test method, then its `@AfterEach` methods even if the test fails. The
 * class itself stays a class, so its fields and helpers work as in Java.
 */
import { New, Sequence, type Statement, StringPrimitive, Test, TestGroup, Try, Variable } from "yukigo-ast";
import type { ClassDecl, MethodDecl } from "../parser/syntax.js";
import { loc, send, seq, sym } from "./builders.js";
import { hasAnnotation } from "./classTable.js";

const annotated = (decl: ClassDecl, ...names: string[]): MethodDecl[] =>
  decl.members.filter((m): m is MethodDecl => m.kind === "Method" && names.some((n) => hasAnnotation(m.modifiers, n)));

export const isTestClass = (decl: ClassDecl): boolean => annotated(decl, "Test").length > 0;

const testOf = (decl: ClassDecl, method: MethodDecl): Test => {
  const instance = sym("#test");
  const calls = (methods: MethodDecl[]): Statement[] => methods.map((m) => send(instance, m.name, []));
  const run = seq([...calls(annotated(decl, "BeforeEach", "Before")), send(instance, method.name, [], method.line)]);
  const after = calls(annotated(decl, "AfterEach", "After"));
  const body = after.length === 0 ? run : new Try(run, [], seq(after));
  const statements = [new Variable(instance, new New(sym(decl.name), [])), body];
  return new Test(new StringPrimitive(method.name), new Sequence(statements), [], loc(method.line));
};

export const testGroupOf = (decl: ClassDecl): TestGroup =>
  new TestGroup(new StringPrimitive(decl.name), seq(annotated(decl, "Test").map((m) => testOf(decl, m))), loc(decl.line));

