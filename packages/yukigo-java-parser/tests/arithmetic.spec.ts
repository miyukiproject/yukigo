import { assert } from "chai";
import { evaluate, method } from "./helpers.js";

const expr = (expression: string): unknown => evaluate("", expression);

describe("arithmetic with Java semantics", () => {
  it("divides ints as integers, truncating towards zero", () => {
    assert.equal(expr("7 / 2"), 3);
    assert.equal(expr("-7 / 2"), -3);
  });

  it("keeps the dividend's sign in %", () => {
    assert.equal(expr("-7 % 3"), -1);
    assert.equal(expr("7 % -3"), 1);
  });

  it("divides as doubles when either operand is a double", () => {
    assert.equal(expr("7 / 2.0"), 3.5);
    assert.equal(evaluate(method("double", "int a = 7; double b = 2; return a / b;"), "M.f()"), 3.5);
  });

  it("wraps int overflow around", () => {
    assert.equal(expr("2147483647 + 1"), -2147483648);
    assert.equal(expr("100000 * 100000"), 1410065408);
    assert.equal(expr("Integer.MIN_VALUE - 1"), 2147483647);
  });

  it("throws ArithmeticException on an integer division by zero, but not a double one", () => {
    const program = method("String", 'try { int z = 0; return "" + (1 / z); } catch (ArithmeticException e) { return e.getMessage(); }');
    assert.equal(evaluate(program, "M.f()"), "/ by zero");
    assert.equal(evaluate(method("boolean", "double z = 0; return 1 / z > 1000;"), "M.f()"), true);
  });

  it("does char arithmetic on the char's code", () => {
    assert.equal(expr("'a' + 1"), 98);
    assert.equal(expr("(char) ('a' + 1)"), "b");
    assert.equal(evaluate(method("char", "char c = 'a'; c++; c += 2; return c;"), "M.f()"), "d");
    assert.equal(evaluate(method("int", "char c = 'A'; int code = c; return code;"), "M.f()"), 65);
    assert.equal(expr("'Z' < 'a'"), true);
  });

  it("converts with casts", () => {
    assert.equal(expr("(int) 3.99"), 3);
    assert.equal(expr("(int) -3.99"), -3);
    assert.equal(expr("(double) 7 / 2"), 3.5);
    assert.equal(expr("(int) 'x'"), 120);
    assert.equal(expr("(byte) 200"), -56);
  });

  it("narrows a compound assignment back to the variable's type", () => {
    assert.equal(evaluate(method("int", "int x = 10; x /= 4; x += 1.7; return x;"), "M.f()"), 3);
  });

  it("concatenates strings with any value, writing doubles with their decimals", () => {
    assert.equal(expr('"a" + 1 + 2'), "a12");
    assert.equal(expr('1 + 2 + "a"'), "3a");
    assert.equal(expr('"x" + 1.0'), "x1.0");
    assert.equal(expr('"x" + 0.1'), "x0.1");
    assert.equal(expr('"x" + 1e10'), "x1.0E10");
    assert.equal(expr("\"x\" + 'c' + true + null"), "xctruenull");
  });

  it("compares primitives by value", () => {
    assert.equal(expr("10 == 10.0"), true);
    assert.equal(expr("'a' == 97"), true);
    assert.equal(expr("3 != 4"), true);
  });

  it("evaluates both sides of boolean & and |, and short-circuits && and ||", () => {
    const members = "static int calls = 0; static boolean t() { calls++; return true; }";
    assert.equal(evaluate(method("int", "boolean b = false & t(); b = true || t(); return calls;", members), "M.f()"), 1);
  });

  it("has postfix and prefix increments", () => {
    assert.equal(evaluate(method("int", "int i = 5; int a = i++; int b = ++i; return a * 100 + b * 10 + i;"), "M.f()"), 577);
  });

  it("does bitwise operations on ints", () => {
    assert.equal(expr("(5 & 3) + (5 | 3) + (5 ^ 3)"), 14);
    assert.equal(expr("1 << 4"), 16);
    assert.equal(expr("-16 >> 2"), -4);
    assert.equal(expr("-1 >>> 28"), 15);
  });
});
