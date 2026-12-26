import { describe, it, beforeEach } from "mocha";
import { expect } from "chai";
import {
  Assert,
  BooleanPrimitive,
  Equality,
  NumberPrimitive,
  Sequence,
  Test,
  TestGroup,
  Failure,
  Raise,
  StringPrimitive,
  Truth,
  Assignment,
  SymbolPrimitive,
  Variable,
} from "yukigo-ast";
import { Interpreter } from "../../src/index.js";
import { FailedAssert } from "../../src/interpreter/components/TestRunner.js";
import { bareLanguage } from "../bareLanguage.js";

describe("Testing Nodes", () => {
  let interpreter: Interpreter;

  beforeEach(() => {
    interpreter = new Interpreter(bareLanguage(), []);
  });

  describe("Assertions", () => {
    it("should pass a valid Equality assertion", () => {
      const assertion = new Assert(
        new BooleanPrimitive(false), // negated = false
        new Equality(new NumberPrimitive(1), new NumberPrimitive(1)),
      );
      // Should not throw
      interpreter.evaluate(new Sequence([assertion]));
    });

    it("should fail an invalid Equality assertion", () => {
      const assertion = new Assert(
        new BooleanPrimitive(false),
        new Equality(new NumberPrimitive(1), new NumberPrimitive(2)),
      );
      expect(() => interpreter.evaluate(new Sequence([assertion]))).to.throw(
        FailedAssert,
      );
    });

    it("should pass a negated invalid Equality assertion", () => {
      const assertion = new Assert(
        new BooleanPrimitive(true), // negated = true
        new Equality(new NumberPrimitive(1), new NumberPrimitive(2)),
      );
      interpreter.evaluate(new Sequence([assertion]));
    });

    it("should pass a Truth assertion", () => {
      const assertion = new Assert(
        new BooleanPrimitive(false),
        new Truth(new BooleanPrimitive(true)),
      );
      interpreter.evaluate(new Sequence([assertion]));
    });

    it("should fail a Truth assertion with false", () => {
      const assertion = new Assert(
        new BooleanPrimitive(false),
        new Truth(new BooleanPrimitive(false)),
      );
      expect(() => interpreter.evaluate(new Sequence([assertion]))).to.throw(
        FailedAssert,
      );
    });

    it("should pass a Failure assertion when code raises error", () => {
      const funcThatRaises = new Raise(new StringPrimitive("Boom"));
      const assertion = new Assert(
        new BooleanPrimitive(false),
        new Failure(funcThatRaises, new StringPrimitive("Boom")),
      );
      interpreter.evaluate(new Sequence([assertion]));
    });

    it("should fail a Failure assertion when code does NOT raise error", () => {
      const funcThatReturns = new NumberPrimitive(1);
      const assertion = new Assert(
        new BooleanPrimitive(false),
        new Failure(funcThatReturns, new StringPrimitive("Boom")),
      );
      expect(() => interpreter.evaluate(new Sequence([assertion]))).to.throw(
        FailedAssert,
      );
    });
  });

  describe("Tests and Groups", () => {
    it("should execute a Test node containing assertions", () => {
      const assertion = new Assert(
        new BooleanPrimitive(false),
        new Equality(new NumberPrimitive(5), new NumberPrimitive(5)),
      );
      const testNode = new Test(
        new StringPrimitive("My Test"),
        new Sequence([assertion]),
      );
      interpreter.evaluate(testNode);
    });

    it("should execute a TestGroup node", () => {
      const assertion = new Assert(
        new BooleanPrimitive(false),
        new Equality(new NumberPrimitive(10), new NumberPrimitive(10)),
      );
      const testNode = new Test(
        new StringPrimitive("Sub Test"),
        new Sequence([assertion]),
      );
      const groupNode = new TestGroup(
        new StringPrimitive("My Group"),
        new Sequence([testNode]),
      );
      interpreter.evaluate(groupNode);
    });

    describe("TestGroup setup", () => {
      const x = new SymbolPrimitive("x");
      const xIs = (value: number) =>
        new Test(
          new StringPrimitive(`x is ${value}`),
          new Sequence([
            new Assert(
              new BooleanPrimitive(false),
              new Equality(new NumberPrimitive(value), x),
            ),
          ]),
        );
      const set = (value: number) =>
        new Sequence([new Assignment(x, new NumberPrimitive(value))]);

      it("runs the setup before each test of the group", () => {
        const group = new TestGroup(
          new StringPrimitive("group"),
          new Sequence([
            new Variable(x, new NumberPrimitive(0)),
            xIs(1),
          ]),
          undefined,
          set(1),
        );
        interpreter.evaluate(group);
      });

      it("runs the enclosing group's setup before a nested group's", () => {
        const inner = new TestGroup(
          new StringPrimitive("inner"),
          new Sequence([xIs(2)]),
          undefined,
          set(2),
        );
        const outer = new TestGroup(
          new StringPrimitive("outer"),
          new Sequence([new Variable(x, new NumberPrimitive(0)), inner]),
          undefined,
          set(1),
        );
        interpreter.evaluate(outer);
      });

      it("fails a test when the setup leaves the wrong state", () => {
        const group = new TestGroup(
          new StringPrimitive("group"),
          new Sequence([new Variable(x, new NumberPrimitive(0)), xIs(5)]),
          undefined,
          set(1),
        );
        expect(() => interpreter.evaluate(group)).to.throw(FailedAssert);
      });
    });
  });
});
