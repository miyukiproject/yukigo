import { assert } from "chai";
import { evaluate, evaluateAll } from "./helpers.js";

const point = `
class Point {
  private int x;
  private int y;
  public Point() { this(0, 0); }
  public Point(int x, int y) { this.x = x; this.y = y; }
  public int getX() { return x; }
  public int sum() { return x + y; }
  public Point plus(Point other) { return new Point(x + other.x, y + other.y); }
  public boolean equals(Object o) { return o instanceof Point && ((Point) o).x == x && ((Point) o).y == y; }
  public String toString() { return "(" + x + ", " + y + ")"; }
}`;

const animals = `
interface Named { String name(); default String greet() { return "Hi, " + name(); } }
abstract class Animal implements Named {
  protected int legs;
  Animal(int legs) { this.legs = legs; }
  public abstract String sound();
  public String describe() { return name() + " says " + sound() + " on " + legs + " legs"; }
}
class Dog extends Animal {
  Dog() { super(4); }
  public String name() { return "Dog"; }
  public String sound() { return "woof"; }
}
class Puppy extends Dog {
  public String sound() { return super.sound() + "!"; }
  public String name() { return "Puppy"; }
}`;

describe("classes and objects", () => {
  it("runs constructors chosen by arity, with this(...)", () => {
    assert.equal(evaluate(point, "new Point(3, 4).sum()"), 7);
    assert.equal(evaluate(point, "new Point().sum()"), 0);
  });

  it("reads another object's fields", () => {
    assert.equal(evaluate(point, "new Point(1, 2).plus(new Point(10, 20)).toString()"), "(11, 22)");
  });

  it("uses toString in concatenation and equals in assertions", () => {
    assert.equal(evaluate(point, '"p = " + new Point(1, 2)'), "p = (1, 2)");
    assert.equal(evaluate(point, "new Point(1, 2).equals(new Point(1, 2))"), true);
    assert.equal(evaluate(point, "new Point(1, 2) == new Point(1, 2)"), false);
  });

  it("dispatches dynamically through abstract classes and interfaces", () => {
    assert.equal(evaluate(animals, "new Dog().describe()"), "Dog says woof on 4 legs");
    assert.equal(evaluate(animals, "new Puppy().describe()"), "Puppy says woof! on 4 legs");
  });

  it("inherits interface default methods", () => {
    assert.equal(evaluate(animals, "new Puppy().greet()"), "Hi, Puppy");
  });

  it("runs super(...) and the implicit super() of a constructor", () => {
    const program = `
      class A { String log = ""; A() { log = log + "A"; } }
      class B extends A { B() { log = log + "B"; } }
      class C extends B { C(int n) { super(); log = log + "C" + n; } String log() { return log; } }`;
    assert.equal(evaluate(program, "new C(1).log()"), "ABC1");
  });

  it("gives fields their default values", () => {
    const program = "class D { int i; double d; boolean b; String s; String all() { return i + \" \" + d + \" \" + b + \" \" + s; } }";
    assert.equal(evaluate(program, "new D().all()"), "0 0.0 false null");
  });

  it("has static methods and static fields shared by every instance", () => {
    const program = `
      class Counter {
        static int created = 0;
        static final int LIMIT = 10;
        Counter() { created++; }
        static int created() { return created; }
        static boolean full() { return created >= LIMIT; }
      }`;
    assert.deepEqual(evaluateAll(program, ["new Counter()", "new Counter()", "Counter.created()", "Counter.created", "Counter.full()"]).slice(2), [2, 2, false]);
  });

  it("calls static methods through an instance, as Java allows", () => {
    assert.equal(evaluate("class S { static int one() { return 1; } int viaThis() { return one() + this.one(); } }", "new S().viaThis()"), 2);
  });

  it("runs static and instance initializer blocks", () => {
    const program = "class I { static int s; static { s = 41; } int i; { i = s + 1; } int i() { return i; } }";
    assert.equal(evaluate(program, "new I().i()"), 42);
  });

  it("reaches a static nested class through its enclosing class", () => {
    assert.equal(evaluate("class Outer { static class Inner { int v() { return 3; } } }", "new Outer.Inner().v()"), 3);
  });

  it("reads and writes a nested class's static fields from outside its enclosing class", () => {
    const program = "class Outer { static class Inner { static int count = 1; static int next() { count++; return count; } } } class User { static int f() { Outer.Inner.count = 10; return Outer.Inner.next() + Outer.Inner.count; } }";
    assert.equal(evaluate(program, "User.f()"), 22);
  });

  it("lets an inner instance read and write its enclosing instance's fields", () => {
    const program = "class Box { int n = 1; class Adder { void add(int k) { n = n + k; } } int run() { Adder a = new Adder(); a.add(4); a.add(5); return n; } }";
    assert.equal(evaluate(program, "new Box().run()"), 10);
  });

  it("keeps nested classes with the same name in different classes apart", () => {
    const program = "class A { static class N { int v() { return 1; } } } class B { static class N { int v() { return 2; } } static int f() { return new N().v(); } }";
    assert.equal(evaluate(program, "B.f()"), 2);
  });

  it("answers instanceof against classes and interfaces", () => {
    assert.deepEqual(
      [evaluate(animals, "new Puppy() instanceof Named"), evaluate(animals, "new Dog() instanceof Puppy"), evaluate(animals, "null instanceof Dog")],
      [true, false, false],
    );
  });

  it("checks reference casts", () => {
    const program = `${animals} class T { static String f() { try { Object o = new Dog(); Puppy p = (Puppy) o; return "no"; } catch (ClassCastException e) { return "cce"; } } }`;
    assert.equal(evaluate(program, "T.f()"), "cce");
  });
});
