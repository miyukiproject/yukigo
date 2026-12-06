import { expect } from "chai";
import {
  ArithmeticBinaryOperation,
  BooleanPrimitive,
  ComparisonOperation,
  Expression,
  NumberPrimitive,
  Primitive,
  Return,
  Sequence,
  SymbolPrimitive,
  UnguardedBody,
  VariablePattern,
} from "yukigo-ast";
import { createGlobalEnv } from "../../src/interpreter/utils.js";
import { RuntimeContext } from "../../src/interpreter/components/RuntimeContext.js";
import { YukigoKernel } from "../../src/interpreter/components/kernel/index.js";
import { EvalCommand } from "../../src/interpreter/components/kernel/commands.js";
import { InterpreterVisitor } from "../../src/interpreter/components/evaluators/index.js";
import {
  RuntimeClass,
  RuntimeFunction,
  YuValue,
} from "../../src/interpreter/primitives/index.js";

/** A one-parameter method that always answers `value`. */
const methodAnswering = (name: string, value: Primitive) =>
  new RuntimeFunction(
    1,
    [
      {
        patterns: [new VariablePattern(new SymbolPrimitive("other"))],
        body: new UnguardedBody(new Sequence([new Return(value)])),
      },
    ],
    name,
    [],
  );

describe("Binary operators on objects", () => {
  let ctx: RuntimeContext;
  let kernel: YukigoKernel;

  const define = (name: string, value: YuValue) => ctx.env.head.set(name, value);
  const run = (expr: Expression) =>
    (kernel.run(new EvalCommand(expr)) as YuValue).toJSON();
  const a = new SymbolPrimitive("a");
  const b = new SymbolPrimitive("b");

  const operatorSelectors = {
    LessThan: "<",
    Equal: "==",
    Plus: "+",
  } as const;

  beforeEach(() => {
    ctx = new RuntimeContext({ operatorSelectors });
    ctx.setEnv(createGlobalEnv());
    kernel = new YukigoKernel(new InterpreterVisitor(ctx));

    const operators = new Map([
      ["<", methodAnswering("<", new BooleanPrimitive(true))],
      ["==", methodAnswering("==", new BooleanPrimitive(true))],
      ["===", methodAnswering("===", new BooleanPrimitive(false))],
      ["+", methodAnswering("+", new NumberPrimitive(42))],
    ]);
    define("WithOperators", new RuntimeClass("WithOperators", new Map(), operators, []));
    define("Plain", new RuntimeClass("Plain", new Map(), new Map(), []));
  });

  describe("when the object defines the operator", () => {
    beforeEach(() => {
      const cls = ctx.env.head.get("WithOperators") as RuntimeClass;
      define("a", cls.instantiate("WithOperators"));
      define("b", cls.instantiate("WithOperators"));
    });

    it("sends comparison operators as messages", () => {
      expect(run(new ComparisonOperation("LessThan", a, b))).to.equal(true);
    });

    it("sends equality as a message", () => {
      expect(run(new ComparisonOperation("Equal", a, b))).to.equal(true);
    });

    it("sends arithmetic operators as messages", () => {
      expect(run(new ArithmeticBinaryOperation("Plus", a, b))).to.equal(42);
    });

    it("never redefines identity", () => {
      expect(run(new ComparisonOperation("Same", a, a))).to.equal(true);
    });
  });

  describe("when the language does not configure operator selectors", () => {
    it("keeps the native operation even if the object defines the method", () => {
      const cls = ctx.env.head.get("WithOperators") as RuntimeClass;
      const env = ctx.env;
      ctx = new RuntimeContext();
      ctx.setEnv(env);
      kernel = new YukigoKernel(new InterpreterVisitor(ctx));
      define("a", cls.instantiate("WithOperators"));
      define("b", cls.instantiate("WithOperators"));

      expect(run(new ComparisonOperation("Equal", a, b))).to.equal(false);
      expect(() => run(new ComparisonOperation("LessThan", a, b))).to.throw(
        /not comparable/,
      );
    });
  });

  describe("when the object does not define the operator", () => {
    beforeEach(() => {
      const cls = ctx.env.head.get("Plain") as RuntimeClass;
      define("a", cls.instantiate("Plain"));
      define("b", cls.instantiate("Plain"));
    });

    it("keeps reference equality", () => {
      expect(run(new ComparisonOperation("Equal", a, b))).to.equal(false);
      expect(run(new ComparisonOperation("Equal", a, a))).to.equal(true);
    });

    it("keeps failing for ordering", () => {
      expect(() => run(new ComparisonOperation("LessThan", a, b))).to.throw(
        /not comparable/,
      );
    });
  });
});
