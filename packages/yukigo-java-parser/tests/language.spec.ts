import { assert } from "chai";
import { Class, Method, ObjectConstructor, Sequence } from "yukigo-ast";
import { java, JavaSyntaxError, JavaUnsupported } from "../src/index.js";

const classNamed = (name: string, ast: unknown[]): Class | undefined =>
  ast.find((n): n is Class => n instanceof Class && n.identifier.value === name);

describe("java as a language definition", () => {
  it("parses the user's code only, and keeps the library in the prelude", () => {
    assert.deepEqual(java.syntax.parse("  "), []);
    assert.isDefined(classNamed("Object", [...java.prelude.ast]));
    assert.isDefined(classNamed("ArrayList", [...java.prelude.ast]));
    assert.isTrue(java.prelude.natives.has("String.length/0"));
  });

  it("ignores package and import declarations", () => {
    assert.lengthOf(java.syntax.parse("package a.b; import java.util.*; import static x.Y.z; class A {}"), 1);
  });

  it("lowers a class to a Class that extends Object, with constructors and static methods", () => {
    const [node] = java.syntax.parse("class A { A(int x) {} static int f() { return 1; } }");
    assert.instanceOf(node, Class);
    const cls = node as Class;
    assert.equal(cls.extendsSymbol?.value, "Object");
    const members = (cls.expression as Sequence).statements;
    assert.isTrue(members.some((m) => m instanceof ObjectConstructor));
    assert.isTrue(members.some((m) => m instanceof Method && m.identifier.value === "f" && m.isStatic));
  });

  it("lowers an interface to a class its implementors include", () => {
    const ast = java.syntax.parse("interface I { int f(); default int g() { return 1; } } class C implements I { public int f() { return 2; } }");
    assert.deepEqual(classNamed("C", ast)?.includes.map((s) => s.value), ["I"]);
    assert.isUndefined(classNamed("I", ast)?.extendsSymbol);
  });

  it("reports syntax errors with their position", () => {
    assert.throws(() => java.syntax.parse("class A { int x = ; }"), JavaSyntaxError, /line 1/);
  });

  it("reports constructs outside the subset", () => {
    assert.throws(() => java.syntax.parse("class A { Object f() { return A.class; } }"), JavaUnsupported, /class literals/);
    assert.throws(() => java.syntax.parse("class A { Object f() { return () -> 1; } }"), JavaUnsupported, /lambdas/);
  });

  it("parses expressions against the classes parsed so far", () => {
    java.syntax.parse("class Box { static int twice(int n) { return n * 2; } }");
    assert.instanceOf(java.syntax.parseExpression("Box.twice(4) / 3"), Object);
  });
});
