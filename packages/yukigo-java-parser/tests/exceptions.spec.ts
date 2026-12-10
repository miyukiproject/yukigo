import { assert } from "chai";
import { evaluate } from "./helpers.js";

const bank = `
class InsufficientFunds extends RuntimeException {
  private final int missing;
  InsufficientFunds(int missing) { super("missing " + missing); this.missing = missing; }
  int missing() { return missing; }
}
class Account {
  private int balance;
  private String log = "";
  void withdraw(int amount) {
    if (amount > balance) { throw new InsufficientFunds(amount - balance); }
    balance -= amount;
  }
  String attempt(int amount) {
    try { withdraw(amount); log += "ok"; }
    catch (InsufficientFunds e) { log += e.getMessage() + "/" + e.missing(); }
    finally { log += "."; }
    return log;
  }
}`;

const caught = (body: string): unknown =>
  evaluate(`class E { static String f() { try { ${body} return "none"; } catch (RuntimeException e) { return e.toString(); } } }`, "E.f()");

describe("exceptions", () => {
  it("throws and catches custom exceptions by type, running finally", () => {
    assert.equal(evaluate(bank, "new Account().attempt(30)"), "missing 30/30.");
  });

  it("lets an exception no catch matches propagate, after finally", () => {
    const program = `${bank} class T { static String log = ""; static String f() {
      try { try { new Account().withdraw(5); } catch (IllegalStateException e) { log += "wrong"; } finally { log += "finally "; } }
      catch (InsufficientFunds e) { log += "outer"; } return log; } }`;
    assert.equal(evaluate(program, "T.f()"), "finally outer");
  });

  it("catches several types in one clause", () => {
    const program = 'class T { static String f(int n) { try { if (n == 0) throw new IllegalStateException("s"); throw new IllegalArgumentException("a"); } catch (IllegalStateException | IllegalArgumentException e) { return e.getMessage(); } } }';
    assert.deepEqual([evaluate(program, "T.f(0)"), evaluate(program, "T.f(1)")], ["s", "a"]);
  });

  it("catches by superclass", () => {
    assert.equal(caught('throw new NumberFormatException("bad");'), "NumberFormatException: bad");
  });

  it("throws NullPointerException on a field of null", () => {
    assert.equal(
      evaluate(`class P { int x; static String f() { P p = null; try { return "" + p.x; } catch (NullPointerException e) { return e.toString(); } } }`, "P.f()"),
      "NullPointerException: Cannot read a field because the value is null",
    );
  });

  it("throws NullPointerException on a message to null", () => {
    assert.equal(caught("String s = null; s.length();"), 'NullPointerException: Cannot invoke "length()" because the value is null');
  });

  it("throws the library's exceptions", () => {
    assert.match(String(caught("int[] a = new int[2]; a[2] = 1;")), /^ArrayIndexOutOfBoundsException: Index 2 out of bounds for length 2/);
    assert.match(String(caught('"abc".charAt(5);')), /^StringIndexOutOfBoundsException/);
    assert.match(String(caught('Integer.parseInt("x1");')), /^NumberFormatException/);
    assert.match(String(caught("new ArrayList<Integer>().get(0);")), /^IndexOutOfBoundsException/);
  });

  it("turns an error of the core into a RuntimeException a program can catch", () => {
    assert.match(String(caught("Object o = new Object(); o.toString().foo();")), /^RuntimeException: /);
  });
});
