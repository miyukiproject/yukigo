import { assert } from "chai";
import { evaluate, method } from "./helpers.js";

describe("control flow", () => {
  it("returns from inside nested ifs", () => {
    const program = 'class S { static String sign(int n) { if (n > 0) { return "+"; } else if (n < 0) { return "-"; } return "0"; } }';
    assert.deepEqual(["S.sign(5)", "S.sign(-2)", "S.sign(0)"].map((e) => evaluate(program, e)), ["+", "-", "0"]);
  });

  it("binds a dangling else to the nearest if", () => {
    assert.equal(evaluate(method("int", "int r = 0; if (true) if (false) r = 1; else r = 2; return r;"), "M.f()"), 2);
  });

  it("has the conditional operator, promoting numeric branches", () => {
    assert.equal(evaluate(method("double", "boolean b = true; return b ? 1 : 2.5;"), "M.f()"), 1);
    assert.equal(evaluate(method("String", 'int n = 4; return n % 2 == 0 ? "even" : "odd";'), "M.f()"), "even");
  });

  it("recurses", () => {
    const program = "class R { static int fact(int n) { return n <= 1 ? 1 : n * fact(n - 1); } static int fib(int n) { if (n < 2) return n; return fib(n - 1) + fib(n - 2); } }";
    assert.equal(evaluate(program, "R.fact(10)"), 3628800);
    assert.equal(evaluate(program, "R.fib(15)"), 610);
  });

  it("runs a switch whose cases do not fall through, on ints, chars and strings", () => {
    const program = `class W {
      static String day(int d) { switch (d) { case 1: return "mon"; case 2: case 3: return "mid"; default: return "other"; } }
      static int grade(char c) { int r; switch (c) { case 'A': r = 10; break; case 'B': r = 8; break; default: r = 0; } return r; }
      static int size(String s) { switch (s) { case "big": return 3; case "small": return 1; } return 2; }
    }`;
    assert.deepEqual(["W.day(1)", "W.day(3)", "W.day(7)"].map((e) => evaluate(program, e)), ["mon", "mid", "other"]);
    assert.deepEqual(["W.grade('B')", "W.grade('F')"].map((e) => evaluate(program, e)), [8, 0]);
    assert.deepEqual(['W.size("big")', 'W.size("medium")'].map((e) => evaluate(program, e)), [3, 2]);
  });

  it("evaluates a switch's selector once", () => {
    const program = "class O { static int n = 0; static int next() { n++; return n; } static int f() { switch (next()) { case 5: return -1; default: return n; } } }";
    assert.equal(evaluate(program, "O.f()"), 1);
  });
});
