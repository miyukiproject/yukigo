import { assert } from "chai";
import { evaluate, method } from "./helpers.js";

const expr = (expression: string): unknown => evaluate("", expression);

describe("the library", () => {
  it("has String's methods", () => {
    assert.equal(expr('"hello".length()'), 5);
    assert.equal(expr('"hello".charAt(1)'), "e");
    assert.equal(expr('"hello".substring(1, 3).toUpperCase()'), "EL");
    assert.equal(expr('"hello".indexOf("l")'), 2);
    assert.equal(expr('"a,b,c".split(",").length'), 3);
    assert.equal(expr('"  hi ".trim().isEmpty()'), false);
    assert.equal(expr('"abc".compareTo("abd")'), -1);
    assert.equal(expr('"Hello".hashCode()'), 69609650);
    assert.equal(expr('"ab".repeat(2).replace("ba", "-")'), "a-b");
  });

  it("compares strings with equals", () => {
    assert.equal(expr('"ab".equals("a" + "b")'), true);
    assert.equal(expr('"ab".equals(null)'), false);
    assert.equal(expr('"AB".equalsIgnoreCase("ab")'), true);
  });

  it("has Math, Integer, Double, Character and Boolean", () => {
    assert.equal(expr("Math.max(3, 7) + Math.abs(-2)"), 9);
    assert.equal(expr("Math.round(2.5)"), 3);
    assert.equal(expr("Math.sqrt(16)"), 4);
    assert.equal(expr('Integer.parseInt("42") + 1'), 43);
    assert.equal(expr("Integer.MAX_VALUE"), 2147483647);
    assert.equal(expr('Double.parseDouble("2.5") * 2'), 5);
    assert.equal(expr("Character.isDigit('7') && Character.isLetter('x')"), true);
    assert.equal(expr("Character.toUpperCase('q')"), "Q");
    assert.equal(expr('String.valueOf(3.0) + String.valueOf(2)'), "3.02");
  });

  it("has arrays, with defaults and initializers", () => {
    assert.equal(evaluate(method("int", "int[] xs = {1, 2, 3}; xs[1] = 10; return xs[0] + xs[1] + xs[2] + xs.length;"), "M.f()"), 17);
    assert.equal(evaluate(method("String", "boolean[] bs = new boolean[2]; String[] ss = new String[1]; return bs[1] + \" \" + ss[0];"), "M.f()"), "false null");
    assert.equal(evaluate(method("int", "int[][] grid = new int[3][4]; grid[2][3] = 5; return grid.length * 10 + grid[2].length + grid[2][3];"), "M.f()"), 39);
  });

  it("shares arrays by reference", () => {
    assert.equal(evaluate(method("int", "int[] a = new int[1]; int[] b = a; b[0] = 7; return a[0];"), "M.f()"), 7);
    assert.equal(evaluate(method("boolean", "int[] a = {1}; int[] b = {1}; return a == b;"), "M.f()"), false);
  });

  it("has ArrayList", () => {
    const body = "ArrayList<Integer> xs = new ArrayList<>(); xs.add(1); xs.add(2); xs.add(0, 5); xs.remove(1); return xs + \" \" + xs.size() + \" \" + xs.get(1) * 10 + \" \" + xs.contains(2);";
    assert.equal(evaluate(method("String", body), "M.f()"), "[5, 2] 2 20 true");
  });

  it("has HashMap", () => {
    const body = 'HashMap<String, Integer> m = new HashMap<>(); m.put("a", 1); m.put("b", 2); m.put("a", 5); return m.get("a") + m.size() + m.getOrDefault("z", 100) + " " + m.containsKey("b") + " " + m.get("z");';
    assert.equal(evaluate(method("String", body), "M.f()"), "107 true null");
  });

  it("has StringBuilder, appending what String.valueOf gives", () => {
    const body = 'StringBuilder sb = new StringBuilder(); sb.append("x").append(1).append(2.0).append(\'c\'); return sb.reverse().toString() + sb.length();';
    assert.equal(evaluate(method("String", body), "M.f()"), "c0.21x6");
  });

  it("gives objects Object's equals, hashCode and toString", () => {
    assert.equal(evaluate("class P {}", "new P().equals(new P())"), false);
    assert.match(String(evaluate("class P {}", "new P().toString()")), /^P@[0-9a-f]+$/);
  });
});
