import { assert } from "chai";
import { evaluate, method, runTests, runThenEvaluate } from "./helpers.js";

/**
 * Java programs the core cannot run yet. Each test states what Java does and
 * is pending until the core gets the mechanism its comment names (the ids are
 * findings of docs/design/language-agnostic-roadmap.md, or the J ids of
 * docs/design/java.md). Unskip one when its mechanism lands.
 */
describe("engine limits (pending)", () => {
  // A2, fixed in the core.
  it("runs while loops", () => {
    assert.equal(evaluate(method("int", "int i = 0; while (i < 3) i++; return i;"), "M.f()"), 3);
  });

  // A2, fixed in the core.
  it("runs do-while loops", () => {
    assert.equal(evaluate(method("int", "int i = 0; do { i += 2; } while (i < 5); return i;"), "M.f()"), 6);
  });

  // A2, fixed in the core.
  it("runs for loops", () => {
    assert.equal(evaluate(method("int", "int s = 0; for (int i = 0; i < 4; i++) s += i; return s;"), "M.f()"), 6);
  });

  // A2, fixed in the core.
  it("runs enhanced for loops over arrays and lists", () => {
    assert.equal(evaluate(method("int", "int s = 0; int[] xs = {1, 2, 3}; for (int x : xs) s += x; return s;"), "M.f()"), 6);
  });

  // A2, fixed in the core.
  it("leaves and skips loop iterations with break and continue", () => {
    const body = "int s = 0; for (int i = 0; i < 10; i++) { if (i % 2 == 0) continue; if (i > 6) break; s += i; } return s;";
    assert.equal(evaluate(method("int", body), "M.f()"), 9);
  });

  // A2 is fixed in the core (Switch.fallthrough), but the transformer does not set the flag yet.
  it.skip("falls through switch cases", () => {
    const body = "int r = 0; switch (1) { case 1: r += 1; case 2: r += 2; break; default: r = 9; } return r;";
    assert.equal(evaluate(method("int", body), "M.f()"), 3);
  });

  // J1 is fixed in the core (labels on loops, break and continue), but the parser still rejects labels.
  it.skip("breaks out of a labeled loop", () => {
    const body = "int n = 0; outer: for (int i = 0; i < 3; i++) { for (int j = 0; j < 3; j++) { if (j == 1) continue outer; if (i == 2) break outer; n++; } } return n;";
    assert.equal(evaluate(method("int", body), "M.f()"), 2);
  });

  // C2: a single double; no 64-bit integers.
  it.skip("computes longs beyond 2^53 exactly", () => {
    assert.equal(evaluate(method("String", 'long x = 3037000500L; return "" + (x * x);'), "M.f()"), "-9223372036709301616");
  });

  // C2: a single double; no 32-bit floats.
  it.skip("rounds floats to 32 bits", () => {
    assert.equal(evaluate(method("String", 'float x = 0.1f; return "" + (x + 0.2f);'), "M.f()"), "0.3");
  });

  // J2, fixed: the lowering picks the overload and the core keeps signatures apart.
  it("overloads methods and constructors by parameter types", () => {
    const program = 'class O { String k; O(int x) { k = "int"; } O(String s) { k = "str"; } static String f(int x) { return "int"; } static String f(String s) { return "str"; } }';
    assert.equal(evaluate(program, 'O.f(1) + O.f("a") + new O(1).k + new O("a").k'), "intstrintstr");
  });

  // E1, fixed: varargs is a rest parameter.
  it("passes variable arguments", () => {
    assert.equal(evaluate("class V { static int count(int... xs) { return xs.length; } }", "V.count(1, 2, 3)"), 3);
    assert.equal(evaluate("class V { static int count(String s, int... xs) { return xs.length; } }", "V.count(\"a\")"), 0);
  });

  // J9, fixed: nested classes are core member classes, and inner ones belong to an enclosing instance.
  it("lets an inner class read its enclosing instance's fields", () => {
    assert.equal(evaluate("class A { int x = 5; class B { int get() { return x; } } int f() { return new B().get(); } }", "new A().f()"), 5);
  });

  // B6, fixed: Java blocks open a scope.
  it("ends a local variable's scope with its block", () => {
    assert.equal(evaluate("class A { int x = 1; int f() { if (true) { int x = 5; } return x; } }", "new A().f()"), 1);
  });

  // D5 and J4, fixed: interfaces are core interfaces, and Java's lookup puts the superclass first.
  it("prefers an inherited class method over an interface default method", () => {
    const program = 'interface I { default String m() { return "I"; } } class B { public String m() { return "B"; } } class C extends B implements I {}';
    assert.equal(evaluate(program, "new C().m()"), "B");
  });

  // J3, fixed: fields start at Java's defaults and their initializers run after super(...).
  it("initializes a subclass's fields after the superclass constructor", () => {
    const program = "class P { P() { init(); } void init() {} } class C extends P { int x = 5; int seen; int late = -1; void init() { seen = x; late = 7; } int seen() { return seen; } int x() { return x; } int late() { return late; } }";
    // init() runs before C's initializers: x is still 0, and late's initializer overwrites what init() wrote.
    assert.deepEqual([evaluate(program, "new C().seen()"), evaluate(program, "new C().x()"), evaluate(program, "new C().late()")], [0, 5, -1]);
  });

  // G1, fixed: main is the program's entry point.
  it("runs public static void main", () => {
    const program = "public class Main { static int ran = 0; public static void main(String[] args) { ran = 1; } }";
    assert.equal(evaluate(program, "Main.ran"), 0);
    assert.equal(runThenEvaluate(program, "Main.ran"), 1);
  });

  // J6, fixed: Java's semantics set a call-depth limit.
  it("throws StackOverflowError on unbounded recursion", () => {
    const program = 'class S { static int f(int n) { return f(n + 1); } static String g() { try { f(0); return "no"; } catch (StackOverflowError e) { return "soe"; } } }';
    assert.equal(evaluate(program, "S.g()"), "soe");
  });

  // G2, fixed: assertThrows checks the exception's type.
  it("fails assertThrows when the code throws another type", () => {
    const tests = `class T {
      @Test void wrongType() { assertThrows(IllegalStateException.class, () -> { throw new IllegalArgumentException(); }); }
      @Test void rightType() { assertThrows(IllegalStateException.class, () -> { throw new IllegalStateException(); }); }
      @Test void subclass() { assertThrows(RuntimeException.class, () -> { throw new IllegalStateException(); }); }
    }`;
    assert.deepEqual(runTests("", tests), { wrongType: "failed", rightType: "passed", subclass: "passed" });
  });

  // J5, fixed: `stringIdentity: "reference"`.
  it("compares strings built at run time by reference with ==", () => {
    assert.equal(evaluate(method("boolean", 'String a = "ab"; String b = new StringBuilder("a").append("b").toString(); return a == b;'), "M.f()"), false);
    assert.equal(evaluate(method("boolean", 'String a = "ab"; String b = "ab"; return a == b && a.equals(b);'), "M.f()"), true);
  });

  it("switches on strings built at run time by content", () => {
    const program = "class S { static int f(String s) { switch (s) { case \"ab\": return 1; default: return 0; } } }";
    assert.equal(evaluate(program, 'S.f(new StringBuilder("a").append("b").toString())'), 1);
  });

  // Not an engine limit: the package's ArrayList and HashMap natives compare by value or identity, not with equals.
  it.skip("finds elements and keys with equals", () => {
    const program = "class P { int x; P(int x) { this.x = x; } public boolean equals(Object o) { return o instanceof P && ((P) o).x == x; } }";
    assert.equal(evaluate(program + method("boolean", "ArrayList<P> xs = new ArrayList<>(); xs.add(new P(1)); return xs.contains(new P(1));"), "M.f()"), true);
  });
});
