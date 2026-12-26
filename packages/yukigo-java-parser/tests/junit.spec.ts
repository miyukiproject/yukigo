import { assert } from "chai";
import { runTests } from "./helpers.js";

const account = `
public class Account {
  private int balance;
  public void deposit(int amount) {
    if (amount <= 0) throw new IllegalArgumentException("amount must be positive");
    balance += amount;
  }
  public int getBalance() { return balance; }
  public double ratio() { return balance / 3.0; }
}`;

describe("JUnit test classes", () => {
  it("runs each @Test method on a new instance, after @BeforeEach", () => {
    const tests = `
      import org.junit.jupiter.api.*;
      import static org.junit.jupiter.api.Assertions.*;
      public class AccountTest {
        private Account account;
        @BeforeEach void setUp() { account = new Account(); account.deposit(100); }
        @Test void deposit() { account.deposit(50); assertEquals(150, account.getBalance()); }
        @Test void freshInstance() { assertEquals(100, account.getBalance()); }
        @Test void comparisons() { assertTrue(account.getBalance() > 0); assertFalse(account.getBalance() < 0); assertNotNull(account); }
        @Test void delta() { assertEquals(33.33, account.ratio(), 0.01); }
        @Test void throwing() { assertThrows(IllegalArgumentException.class, () -> account.deposit(-1)); }
        @Test void notThrowing() { assertDoesNotThrow(() -> account.deposit(1)); }
      }`;
    assert.deepEqual(runTests(account, tests), {
      deposit: "passed",
      freshInstance: "passed",
      comparisons: "passed",
      delta: "passed",
      throwing: "passed",
      notThrowing: "passed",
    });
  });

  it("reports failing assertions and uncaught exceptions as not passed", () => {
    const tests = `
      public class FailingTest {
        @Test void wrong() { assertEquals(1, new Account().getBalance()); }
        @Test void throwsUnexpectedly() { new Account().deposit(0); }
        @Test void doesNotThrow() { assertThrows(IllegalArgumentException.class, () -> new Account().deposit(5)); }
        @Test void explicitFail() { fail("never"); }
      }`;
    const statuses = runTests(account, tests);
    assert.notInclude(Object.values(statuses), "passed");
    assert.hasAllKeys(statuses, ["wrong", "throwsUnexpectedly", "doesNotThrow", "explicitFail"]);
  });

  it("uses equals for assertEquals on objects, and helpers of the test class", () => {
    const program = "class P { int x; P(int x) { this.x = x; } public boolean equals(Object o) { return ((P) o).x == x; } }";
    const tests = `class PTest {
      P make() { return new P(2); }
      @Test void equal() { assertEquals(new P(2), make()); assertNotEquals(new P(3), make()); }
      @Test void same() { P p = make(); assertSame(p, p); assertNotSame(p, make()); }
    }`;
    assert.deepEqual(runTests(program, tests), { equal: "passed", same: "passed" });
  });
});
