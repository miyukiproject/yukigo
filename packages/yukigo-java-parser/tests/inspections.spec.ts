import { assert } from "chai";
import { Analyzer } from "yukigo";
import { Class, Interface, Method, ParameterizedType, Sequence, SimpleType, TypeSignature } from "yukigo-ast";
import { java } from "../src/index.js";
import { evaluate } from "./helpers.js";

const membersOf = (node: unknown): unknown[] => ((node as Class | Interface).expression as Sequence).statements;

const signaturesOf = (node: unknown): string[] =>
  membersOf(node)
    .filter((m): m is TypeSignature => m instanceof TypeSignature)
    .map((s) => `${s.identifier.value} :: ${s.body.toString()}`);

const passes = (code: string, inspection: string, binding = "*"): boolean =>
  new Analyzer().analyze(java.syntax.parse(code), [{ inspection, binding, args: [], expected: true }])[0].actual;

const figuras = `
interface Figura { double area(); }
class Cuadrado implements Figura { public double area() { return 1; } }
class Circulo implements Figura { public double area() { return 2; } }
class Calc { double total(Figura f) { return f.area(); } }
class Otro { int doble(int x) { return x * 2; } }`;

describe("java declares types as Mulang's Java does", () => {
  it("gives each method a signature, with its parameter and return types", () => {
    const [cls] = java.syntax.parse("class A { int f(int a, String b) { return a; } void g() {} }");
    const [f, g] = membersOf(cls).filter((m): m is TypeSignature => m instanceof TypeSignature);
    assert.equal(f.identifier.value, "f");
    assert.instanceOf(f.body, ParameterizedType);
    const body = f.body as ParameterizedType;
    assert.deepEqual(body.inputs.map((t) => (t as SimpleType).value), ["int", "String"]);
    assert.equal((body.returnType as SimpleType).value, "int");
    assert.equal(g.identifier.value, "g");
  });

  it("keeps an interface's abstract method as its signature alone", () => {
    const [iface] = java.syntax.parse("interface Figura { double area(); default double doble() { return area() * 2; } }");
    assert.lengthOf(signaturesOf(iface), 2);
    assert.deepEqual(membersOf(iface).filter((m) => m instanceof Method).map((m) => (m as Method).identifier.value), ["doble"]);
  });

  it("gives each field a signature with its type", () => {
    const [cls] = java.syntax.parse("class A { private Figura figura; static int n = 1; }");
    const fields = membersOf(cls).filter((m): m is TypeSignature => m instanceof TypeSignature && m.body instanceof SimpleType);
    assert.deepEqual(fields.map((s) => [s.identifier.value, (s.body as SimpleType).value]), [["figura", "Figura"], ["n", "int"]]);
  });

  it("still runs an interface's default method over an abstract one", () => {
    const program = "interface Figura { double area(); default double doble() { return area() * 2; } } class C implements Figura { private int n = 1; public double area() { return 3; } }";
    assert.equal(evaluate(program, "new C().doble()"), 6);
  });
});

describe("java under Mulang's object inspections", () => {
  it("UsesStaticPolymorphism: code typed with an interface two classes implement", () => {
    assert.isTrue(passes(figuras, "UsesStaticPolymorphism", "Calc"));
    assert.isFalse(passes(figuras, "UsesStaticPolymorphism", "Otro"));
    assert.isFalse(passes(figuras.replace("class Circulo implements Figura", "class Circulo"), "UsesStaticPolymorphism", "Calc"));
  });

  it("UsesStaticPolymorphism counts a field or a local typed with the interface", () => {
    const withField = `${figuras}\nclass Dibujo { private Figura figura; }`;
    assert.isTrue(passes(withField, "UsesStaticPolymorphism", "Dibujo"));
    const withLocal = `${figuras}\nclass Lienzo { void pintar() { Figura f = new Cuadrado(); } }`;
    assert.isTrue(passes(withLocal, "UsesStaticPolymorphism", "Lienzo"));
  });

  it("UsesStaticMethodOverload: two methods of a name with different parameters", () => {
    assert.isTrue(passes("class A { int f(int a) { return a; } int f(int a, int b) { return a + b; } }", "UsesStaticMethodOverload"));
    assert.isFalse(passes("class A { int f(int a) { return a; } int g(int a, int b) { return a + b; } }", "UsesStaticMethodOverload"));
  });

  it("a class with several constructors overloads no method", () => {
    assert.isFalse(passes("class A { A() {} A(int x) {} }", "UsesStaticMethodOverload"));
  });
});
