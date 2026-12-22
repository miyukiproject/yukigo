import { assert } from "chai";
import { Interpreter } from "yukigo";
import { java } from "../src/index.js";
import { evaluate, method } from "./helpers.js";

/** Constructs and library classes that docs/design/java.md "Completion" adds. */
describe("completion", () => {
  describe("jumps", () => {
    it("falls through from the matching case to the next break", () => {
      const body = "String r = \"\"; switch (2) { case 1: r += \"a\"; case 2: r += \"b\"; case 3: r += \"c\"; break; case 4: r += \"d\"; } return r;";
      assert.equal(evaluate(method("String", body), "M.f()"), "bc");
    });

    it("falls through into default", () => {
      const body = "int r = 0; switch (5) { case 1: r = 1; default: r += 10; case 2: r += 2; } return r;";
      assert.equal(evaluate(method("int", body), "M.f()"), 12);
    });

    it("continues a labeled outer loop", () => {
      const body = "int n = 0; outer: for (int i = 0; i < 3; i++) { for (int j = 0; j < 3; j++) { if (j > i) continue outer; n++; } } return n;";
      assert.equal(evaluate(method("int", body), "M.f()"), 6);
    });

    it("breaks a labeled while from inside a switch", () => {
      const body = "int i = 0; loop: while (true) { switch (i) { case 3: break loop; default: i++; } } return i;";
      assert.equal(evaluate(method("int", body), "M.f()"), 3);
    });

    it("breaks a labeled switch", () => {
      const body = "int r = 0; sw: switch (1) { case 1: for (int i = 0; i < 5; i++) { if (i == 2) break sw; r++; } r = 100; } return r;";
      assert.equal(evaluate(method("int", body), "M.f()"), 2);
    });
  });

  describe("floats", () => {
    it("writes a float with the fewest digits that read back as it", () => {
      assert.equal(evaluate(method("String", 'float x = 1.1f; return "" + x + " " + (x * 3) + " " + (1.0f / 3);'), "M.f()"), "1.1 3.3000002 0.33333334");
    });
  });

  describe("collections by equals", () => {
    const point = "class P { int x; P(int x) { this.x = x; } public boolean equals(Object o) { return o instanceof P && ((P) o).x == x; } public int hashCode() { return x; } public String toString() { return \"P\" + x; } }";

    it("iterates a list with for-each", () => {
      assert.equal(evaluate(method("int", "ArrayList<Integer> xs = new ArrayList<>(); xs.add(1); xs.add(2); int s = 0; for (int x : xs) s += x; return s;"), "M.f()"), 3);
    });

    it("finds an element with equals", () => {
      assert.equal(evaluate(point + method("int", "ArrayList<P> xs = new ArrayList<>(); xs.add(new P(1)); xs.add(new P(2)); return xs.indexOf(new P(2));"), "M.f()"), 1);
    });

    it("finds strings and numbers by value", () => {
      assert.equal(evaluate(method("boolean", 'ArrayList<String> xs = new ArrayList<>(); xs.add(new StringBuilder("a").append("b").toString()); return xs.contains("ab");'), "M.f()"), true);
    });

    it("removes an element given as an object", () => {
      assert.equal(evaluate(point + method("int", "ArrayList<P> xs = new ArrayList<>(); xs.add(new P(1)); xs.add(new P(2)); xs.remove(new P(1)); return xs.get(0).x;"), "M.f()"), 2);
    });

    it("keys a map with equals", () => {
      assert.equal(evaluate(point + method("int", "HashMap<P, Integer> m = new HashMap<>(); m.put(new P(1), 10); m.put(new P(1), 20); return m.size() * 100 + m.get(new P(1));"), "M.f()"), 120);
    });

    it("writes a map as Java does", () => {
      assert.equal(evaluate(method("String", 'HashMap<String, Integer> m = new HashMap<>(); m.put("a", 1); m.put("b", 2); return m.toString();'), "M.f()"), "{a=1, b=2}");
    });

    it("iterates a map's entries", () => {
      const body = 'HashMap<String, Integer> m = new HashMap<>(); m.put("a", 1); m.put("b", 2); String r = ""; for (Map.Entry<String, Integer> e : m.entrySet()) r += e.getKey() + e.getValue(); return r;';
      assert.equal(evaluate(method("String", body), "M.f()"), "a1b2");
    });

    it("iterates a map's keys and sums its values", () => {
      const body = 'HashMap<String, Integer> m = new HashMap<>(); m.put("a", 1); m.put("b", 2); String k = ""; for (String s : m.keySet()) k += s; int t = 0; for (int v : m.values()) t += v; return k + t;';
      assert.equal(evaluate(method("String", body), "M.f()"), "ab3");
    });

    it("keeps Map.Entry apart from a program's own Entry", () => {
      const program = "class Entry { int x = 9; }";
      const body = 'HashMap<String, Integer> m = new HashMap<>(); m.put("a", 1); String r = ""; for (Map.Entry<String, Integer> e : m.entrySet()) r += e.getKey() + e.getValue(); return r + new Entry().x;';
      assert.equal(evaluate(program + method("String", body), "M.f()"), "a19");
    });

    it("puts if absent and finds values", () => {
      const body = 'HashMap<String, Integer> m = new HashMap<>(); m.put("a", 1); m.putIfAbsent("a", 5); m.putIfAbsent("b", 2); return m.get("a") + m.get("b") + (m.containsValue(2) ? 10 : 0);';
      assert.equal(evaluate(method("int", body), "M.f()"), 13);
    });

    it("keeps a set of distinct elements by equals", () => {
      const body = "HashSet<P> s = new HashSet<>(); s.add(new P(1)); s.add(new P(1)); s.add(new P(2)); return s.size() + (s.contains(new P(2)) ? 10 : 0) + (s.add(new P(2)) ? 100 : 0);";
      assert.equal(evaluate(point + method("int", body), "M.f()"), 12);
    });

    it("writes a list of objects with their toString", () => {
      assert.equal(evaluate(point + method("String", "ArrayList<P> xs = new ArrayList<>(); xs.add(new P(1)); xs.add(new P(2)); return xs.toString();"), "M.f()"), "[P1, P2]");
    });

    it("builds lists from others and with List.of", () => {
      assert.equal(evaluate(method("String", "List<Integer> a = List.of(1, 2); ArrayList<Integer> b = new ArrayList<>(a); b.add(3); return b.toString() + a.size();"), "M.f()"), "[1, 2, 3]2");
    });
  });

  describe("enums", () => {
    const color = "enum Color { RED, GREEN, BLUE }";
    const planet = "enum Planet { MERCURY(3.7), EARTH(9.8); private final double gravity; Planet(double gravity) { this.gravity = gravity; } double weight(double mass) { return mass * gravity; } }";

    it("names and numbers its constants", () => {
      assert.equal(evaluate(color, 'Color.GREEN.name() + Color.GREEN.ordinal() + Color.BLUE'), "GREEN1BLUE");
    });

    it("lists its constants in order", () => {
      assert.equal(evaluate(color + method("String", 'String r = ""; for (Color c : Color.values()) r += c.ordinal(); return r + Color.values().length;'), "M.f()"), "0123");
    });

    it("finds a constant by name", () => {
      assert.equal(evaluate(color, 'Color.valueOf("BLUE") == Color.BLUE'), true);
    });

    it("throws for an unknown name", () => {
      assert.equal(evaluate(color + method("String", 'try { Color.valueOf("PINK"); return "no"; } catch (IllegalArgumentException e) { return e.getMessage(); }'), "M.f()"), "No enum constant Color.PINK");
    });

    it("compares constants by identity and order", () => {
      assert.equal(evaluate(color, "(Color.RED == Color.RED) && Color.RED != Color.BLUE && Color.RED.compareTo(Color.BLUE) < 0 && Color.RED.equals(Color.RED)"), true);
    });

    it("switches on its constants by their bare names", () => {
      const body = 'Color c = Color.GREEN; switch (c) { case RED: return "r"; case GREEN: return "g"; default: return "?"; }';
      assert.equal(evaluate(color + method("String", body), "M.f()"), "g");
    });

    it("has fields, constructors and methods", () => {
      assert.equal(evaluate(planet, "Planet.EARTH.weight(10)"), 98);
    });

    it("is nested in a class and used from it", () => {
      const program = "class Light { enum State { ON, OFF } State s = State.OFF; void toggle() { s = s == State.ON ? State.OFF : State.ON; } String show() { return s.toString(); } }";
      assert.equal(evaluate(program + method("String", "Light l = new Light(); l.toggle(); return l.show();"), "M.f()"), "ON");
    });

    it("implements an interface", () => {
      const program = 'interface Named { String label(); } enum Size implements Named { S, L; public String label() { return name().toLowerCase(); } }';
      assert.equal(evaluate(program + method("String", "Named n = Size.L; return n.label();"), "M.f()"), "l");
    });

    it("keeps a map keyed by constants", () => {
      assert.equal(evaluate(color + method("int", "HashMap<Color, Integer> m = new HashMap<>(); m.put(Color.RED, 1); m.put(Color.RED, 2); return m.get(Color.RED) + m.size();"), "M.f()"), 3);
    });
  });

  describe("anonymous and local classes", () => {
    const counter = "interface Counter { int next(); }";

    it("implements an interface in place", () => {
      const body = "Counter c = new Counter() { int n = 0; public int next() { n++; return n; } }; c.next(); return c.next();";
      assert.equal(evaluate(counter + method("int", body), "M.f()"), 2);
    });

    it("reads the locals around it", () => {
      const body = "int base = 10; Counter c = new Counter() { public int next() { return base + 1; } }; return c.next();";
      assert.equal(evaluate(counter + method("int", body), "M.f()"), 11);
    });

    it("extends a class, passing arguments to its constructor", () => {
      const program = "abstract class Shape { int side; Shape(int side) { this.side = side; } abstract int area(); }";
      const body = "int k = 2; Shape s = new Shape(3) { int area() { return side * side * k; } }; return s.area();";
      assert.equal(evaluate(program + method("int", body), "M.f()"), 18);
    });

    it("reads the fields of the instance it is created in", () => {
      const program = counter + " class Box { int size = 7; Counter counter() { return new Counter() { public int next() { return size; } }; } }";
      assert.equal(evaluate(program, "new Box().counter().next()"), 7);
    });

    it("overrides a method of a concrete class and calls super", () => {
      const program = 'class Greeter { String greet() { return "hi"; } }';
      assert.equal(evaluate(program + method("String", 'Greeter g = new Greeter() { String greet() { return super.greet() + "!"; } }; return g.greet();'), "M.f()"), "hi!");
    });

    it("nests one anonymous class in another", () => {
      const body = "int a = 1; Counter outer = new Counter() { public int next() { int b = 2; Counter inner = new Counter() { public int next() { return a + b; } }; return inner.next(); } }; return outer.next();";
      assert.equal(evaluate(counter + method("int", body), "M.f()"), 3);
    });

    it("is a field initializer", () => {
      const program = counter + " class Holder { int k = 4; Counter c = new Counter() { public int next() { return k * 2; } }; }";
      assert.equal(evaluate(program, "new Holder().c.next()"), 8);
    });

    it("declares a class inside a method", () => {
      const body = "int base = 5; class Adder { int plus(int x) { return base + x; } } Adder a = new Adder(); return a.plus(1) + new Adder().plus(2);";
      assert.equal(evaluate(method("int", body), "M.f()"), 13);
    });

    it("declares a local class with a constructor", () => {
      const body = "String sep = \"-\"; class Pair { String a; String b; Pair(String a, String b) { this.a = a; this.b = b; } String show() { return a + sep + b; } } return new Pair(\"x\", \"y\").show();";
      assert.equal(evaluate(method("String", body), "M.f()"), "x-y");
    });

    it("gives an enum constant a body of its own", () => {
      const program = "enum Op { PLUS { int apply(int a, int b) { return a + b; } }, TIMES { int apply(int a, int b) { return a * b; } }; abstract int apply(int a, int b); }";
      assert.equal(evaluate(program, "Op.PLUS.apply(2, 3) * 10 + Op.TIMES.apply(2, 3)"), 56);
    });
  });

  describe("lambdas and method references", () => {
    const list = "ArrayList<Integer> xs = new ArrayList<>(); xs.add(3); xs.add(1); xs.add(2);";

    it("is a Function", () => {
      assert.equal(evaluate(method("int", "Function<Integer, Integer> inc = x -> x + 1; return inc.apply(2);"), "M.f()"), 3);
    });

    it("implements a program's own functional interface, with typed parameters", () => {
      const program = "interface Op { int apply(int a, int b); }";
      assert.equal(evaluate(program + method("int", "Op add = (a, b) -> a + b; Op mul = (int a, int b) -> { return a * b; }; return add.apply(2, 3) * 10 + mul.apply(2, 3);"), "M.f()"), 56);
    });

    it("reads the locals around it", () => {
      assert.equal(evaluate(method("int", "int k = 10; Supplier<Integer> s = () -> k * 2; return s.get();"), "M.f()"), 20);
    });

    it("reads and writes the fields of the instance it is created in", () => {
      const program = "class Counter { int n = 0; Runnable inc() { return () -> n++; } int run() { Runnable r = inc(); r.run(); r.run(); return n; } }";
      assert.equal(evaluate(program, "new Counter().run()"), 2);
    });

    it("means the enclosing instance by this", () => {
      const program = 'class Named { String name = "n"; Supplier<String> who() { return () -> this.name + this.getClass2(); } String getClass2() { return "!"; } }';
      assert.equal(evaluate(program, "new Named().who().get()"), "n!");
    });

    it("goes through a list with forEach", () => {
      assert.equal(evaluate(method("int", list + " int[] sum = {0}; xs.forEach(x -> sum[0] += x); return sum[0];"), "M.f()"), 6);
    });

    it("removes and replaces with predicates and operators", () => {
      assert.equal(evaluate(method("String", list + " xs.removeIf(x -> x % 2 == 0); xs.replaceAll(x -> x * 10); return xs.toString();"), "M.f()"), "[30, 10]");
    });

    it("sorts with comparators", () => {
      const body = list + ' xs.sort((a, b) -> a - b); String up = xs.toString(); xs.sort(Comparator.reverseOrder()); return up + xs;';
      assert.equal(evaluate(method("String", body), "M.f()"), "[1, 2, 3][3, 2, 1]");
    });

    it("sorts by a key with a method reference", () => {
      const body = 'ArrayList<String> ws = new ArrayList<>(); ws.add("ccc"); ws.add("a"); ws.add("bb"); ws.sort(Comparator.comparing(String::length)); return ws.toString();';
      assert.equal(evaluate(method("String", body), "M.f()"), "[a, bb, ccc]");
    });

    it("composes comparators", () => {
      const program = 'class P { String n; int a; P(String n, int a) { this.n = n; this.a = a; } String n() { return n; } int a() { return a; } public String toString() { return n + a; } }';
      const body = 'ArrayList<P> ps = new ArrayList<>(); ps.add(new P("b", 1)); ps.add(new P("a", 2)); ps.add(new P("a", 1)); ps.sort(Comparator.comparing(P::n).thenComparing(Comparator.comparingInt(P::a).reversed())); return ps.toString();';
      assert.equal(evaluate(program + method("String", body), "M.f()"), "[a2, a1, b1]");
    });

    it("composes functions and predicates", () => {
      const body = "Function<Integer, Integer> inc = x -> x + 1; Function<Integer, Integer> dbl = x -> x * 2; Predicate<Integer> even = x -> x % 2 == 0; return inc.andThen(dbl).apply(3) + inc.compose(dbl).apply(3) + (even.negate().test(3) ? 100 : 0) + (even.and(x -> x > 2).test(2) ? 1000 : 0);";
      assert.equal(evaluate(method("int", body), "M.f()"), 115);
    });

    it("refers to static, bound and constructor methods", () => {
      const program = "class Box { int v; Box(int v) { this.v = v; } int twice() { return v * 2; } }";
      const body = 'Function<String, Integer> parse = Integer::parseInt; Function<Integer, Box> make = Box::new; Box b = make.apply(parse.apply("21")); Supplier<Integer> t = b::twice; BinaryOperator<Integer> max = Math::max; return max.apply(t.get(), 5);';
      assert.equal(evaluate(program + method("int", body), "M.f()"), 42);
    });

    it("prints each element with System.out::println", () => {
      assert.doesNotThrow(() => evaluate(method("int", list + " xs.forEach(System.out::println); return 0;"), "M.f()"));
    });

    it("counts with a map's merge and walks it with forEach", () => {
      const body = 'HashMap<String, Integer> m = new HashMap<>(); String[] ws = {"a", "b", "a"}; for (String w : ws) m.merge(w, 1, Integer::sum); String[] out = {""}; m.forEach((k, v) -> out[0] += k + v); return out[0];';
      assert.equal(evaluate(method("String", body), "M.f()"), "a2b1");
    });

    it("is passed to a program's own method", () => {
      const program = "class Util { static int applyTwice(Function<Integer, Integer> f, int x) { return f.apply(f.apply(x)); } static int run() { return applyTwice(x -> x * 3, 2); } }";
      assert.equal(evaluate(program, "Util.run()"), 18);
    });

    it("is returned from a method", () => {
      const program = "class Adders { static Function<Integer, Integer> adder(int n) { return x -> x + n; } }";
      assert.equal(evaluate(program, "Adders.adder(5).apply(1)"), 6);
    });

    it("sorts with Collections and lists with Arrays", () => {
      const body = 'List<Integer> xs = Arrays.asList(3, 1, 2); Collections.sort(xs); Integer[] arr = {2, 1}; Arrays.sort(arr); return xs + Arrays.toString(arr) + Collections.max(xs);';
      assert.equal(evaluate(method("String", body), "M.f()"), "[1, 2, 3][1, 2]3");
    });
  });

  describe("qualified this and super", () => {
    it("reaches the enclosing instance with Outer.this", () => {
      const program = "class Outer { int x = 1; class Inner { int x = 2; int both() { return Outer.this.x * 10 + this.x; } } int run() { return new Inner().both(); } }";
      assert.equal(evaluate(program, "new Outer().run()"), 12);
    });

    it("runs an interface's default method with I.super.m()", () => {
      const program = 'interface A { default String hi() { return "A"; } } interface B { default String hi() { return "B"; } } class C implements A, B { public String hi() { return A.super.hi() + B.super.hi(); } }';
      assert.equal(evaluate(program, "new C().hi()"), "AB");
    });
  });

  describe("a class table per parse", () => {
    it("does not see the classes of an unrelated parse", () => {
      // Seen, the earlier Leaky would be checked for a static field it lacks.
      java.syntax.parse("class Leaky {}");
      assert.doesNotThrow(() => java.syntax.parse("class Other { static int f() { return Leaky.count; } }"));
    });

    it("sees the program's classes in code parsed against it", () => {
      const program = java.syntax.parse('class Shared { static String v() { return "ab"; } }');
      const tests = java.syntax.parse("class UsesShared { static int f() { return Shared.v().length(); } }", { program });
      assert.equal(new Interpreter(java, [...program, ...tests]).evaluate(java.syntax.parseExpression("UsesShared.f()", { program: tests })).toJSON(), 2);
    });
  });
});
