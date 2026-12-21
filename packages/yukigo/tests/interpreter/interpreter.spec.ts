import {
  Application,
  ArithmeticBinaryOperation,
  ArithmeticUnaryOperation,
  Assignment,
  AssignOperation,
  BitwiseBinaryOperation,
  BitwiseUnaryOperation,
  BooleanPrimitive,
  ComparisonOperation,
  CompositionExpression,
  Equation,
  Function,
  Lambda,
  ListPrimitive,
  ListUnaryOperation,
  LiteralPattern,
  LogicalBinaryOperation,
  LogicalUnaryOperation,
  NumberPrimitive,
  RangeExpression,
  Return,
  Sequence,
  SimpleType,
  StringOperation,
  StringPrimitive,
  SymbolPrimitive,
  TypeCast,
  UnguardedBody,
  Variable,
  VariablePattern,
} from "yukigo-ast";
import { Interpreter } from "../../src/interpreter/index.js";
import { assert } from "chai";
import { YukigoKernel } from "../../src/interpreter/components/kernel/index.js";
import { RuntimeContext } from "../../src/interpreter/components/RuntimeContext.js";
import {
  YuValue,
  isLazyList,
  LazyStepResult,
} from "../../src/interpreter/primitives/index.js";
import { InterpreterVisitor } from "../../src/interpreter/components/evaluators/index.js";
import { bareLanguage } from "../bareLanguage.js";

describe("Interpreter Spec", () => {
  let interpreter: Interpreter;
  beforeEach(() => {
    interpreter = new Interpreter(bareLanguage(), []);
  });
  it("Evaluates ArithmeticBinaryOperation", () => {
    assert.equal(
      (
        interpreter.evaluate(
          new ArithmeticBinaryOperation(
            "Plus",
            new NumberPrimitive(3),
            new NumberPrimitive(4),
          ),
        ) as YuValue
      ).toJSON(),
      7,
    );
    assert.equal(
      (
        interpreter.evaluate(
          new ArithmeticBinaryOperation(
            "Minus",
            new NumberPrimitive(3),
            new NumberPrimitive(4),
          ),
        ) as YuValue
      ).toJSON(),
      -1,
    );
    assert.equal(
      (
        interpreter.evaluate(
          new ArithmeticBinaryOperation(
            "Multiply",
            new NumberPrimitive(3),
            new NumberPrimitive(4),
          ),
        ) as YuValue
      ).toJSON(),
      12,
    );
    assert.equal(
      (
        interpreter.evaluate(
          new ArithmeticBinaryOperation(
            "Divide",
            new NumberPrimitive(3),
            new NumberPrimitive(4),
          ),
        ) as YuValue
      ).toJSON(),
      0.75,
    );
    assert.equal(
      (
        interpreter.evaluate(
          new ArithmeticBinaryOperation(
            "Modulo",
            new NumberPrimitive(3),
            new NumberPrimitive(4),
          ),
        ) as YuValue
      ).toJSON(),
      3,
    );
    assert.equal(
      (
        interpreter.evaluate(
          new ArithmeticBinaryOperation(
            "Power",
            new NumberPrimitive(3),
            new NumberPrimitive(4),
          ),
        ) as YuValue
      ).toJSON(),
      81,
    );
    assert.equal(
      (
        interpreter.evaluate(
          new ArithmeticBinaryOperation(
            "Min",
            new NumberPrimitive(3),
            new NumberPrimitive(4),
          ),
        ) as YuValue
      ).toJSON(),
      3,
    );
    assert.equal(
      (
        interpreter.evaluate(
          new ArithmeticBinaryOperation(
            "Max",
            new NumberPrimitive(3),
            new NumberPrimitive(4),
          ),
        ) as YuValue
      ).toJSON(),
      4,
    );
  });

  it("Evaluates ArithmeticUnaryOperation", () => {
    assert.equal(
      (
        interpreter.evaluate(
          new ArithmeticUnaryOperation("Round", new NumberPrimitive(3.4)),
        ) as YuValue
      ).toJSON(),
      3,
    );
    assert.equal(
      (
        interpreter.evaluate(
          new ArithmeticUnaryOperation("Round", new NumberPrimitive(3.5)),
        ) as YuValue
      ).toJSON(),
      4,
    );
    assert.equal(
      (
        interpreter.evaluate(
          new ArithmeticUnaryOperation("Absolute", new NumberPrimitive(-3)),
        ) as YuValue
      ).toJSON(),
      3,
    );
    assert.equal(
      (
        interpreter.evaluate(
          new ArithmeticUnaryOperation("Absolute", new NumberPrimitive(3)),
        ) as YuValue
      ).toJSON(),
      3,
    );
    assert.equal(
      (
        interpreter.evaluate(
          new ArithmeticUnaryOperation("Ceil", new NumberPrimitive(3.3)),
        ) as YuValue
      ).toJSON(),
      4,
    );
    assert.equal(
      (
        interpreter.evaluate(
          new ArithmeticUnaryOperation("Floor", new NumberPrimitive(3.3)),
        ) as YuValue
      ).toJSON(),
      3,
    );
    assert.equal(
      (
        interpreter.evaluate(
          new ArithmeticUnaryOperation("Negation", new NumberPrimitive(3.3)),
        ) as YuValue
      ).toJSON(),
      -3.3,
    );
    assert.equal(
      (
        interpreter.evaluate(
          new ArithmeticUnaryOperation("Sqrt", new NumberPrimitive(25)),
        ) as YuValue
      ).toJSON(),
      5,
    );
  });
  describe("Evaluates ComparisonOperation", () => {
    it("Equal Operator", () => {
      assert.equal(
        (
          interpreter.evaluate(
            new ComparisonOperation(
              "Equal",
              new NumberPrimitive(3.4),
              new NumberPrimitive(3.4),
            ),
          ) as YuValue
        ).toJSON(),
        true,
      );
      assert.equal(
        (
          interpreter.evaluate(
            new ComparisonOperation(
              "Equal",
              new NumberPrimitive(3.4),
              new NumberPrimitive(4),
            ),
          ) as YuValue
        ).toJSON(),
        false,
      );
      assert.equal(
        (
          interpreter.evaluate(
            new ComparisonOperation(
              "Equal",
              new NumberPrimitive(3),
              new StringPrimitive("3"),
            ),
          ) as YuValue
        ).toJSON(),
        false,
      );
      assert.equal(
        (
          interpreter.evaluate(
            new ComparisonOperation(
              "Equal",
              new NumberPrimitive(3),
              new StringPrimitive("4"),
            ),
          ) as YuValue
        ).toJSON(),
        false,
      );
    });
    it("NotEqual Operator", () => {
      assert.equal(
        (
          interpreter.evaluate(
            new ComparisonOperation(
              "NotEqual",
              new NumberPrimitive(3.4),
              new NumberPrimitive(3.4),
            ),
          ) as YuValue
        ).toJSON(),
        false,
      );
      assert.equal(
        (
          interpreter.evaluate(
            new ComparisonOperation(
              "NotEqual",
              new NumberPrimitive(3.4),
              new NumberPrimitive(4),
            ),
          ) as YuValue
        ).toJSON(),
        true,
      );
      assert.equal(
        (
          interpreter.evaluate(
            new ComparisonOperation(
              "NotEqual",
              new NumberPrimitive(3),
              new StringPrimitive("3"),
            ),
          ) as YuValue
        ).toJSON(),
        true,
      );
      assert.equal(
        (
          interpreter.evaluate(
            new ComparisonOperation(
              "NotEqual",
              new NumberPrimitive(3),
              new StringPrimitive("4"),
            ),
          ) as YuValue
        ).toJSON(),
        true,
      );
    });
    it("Same Operator", () => {
      assert.equal(
        (
          interpreter.evaluate(
            new ComparisonOperation(
              "Same",
              new NumberPrimitive(3.4),
              new NumberPrimitive(3.4),
            ),
          ) as YuValue
        ).toJSON(),
        true,
      );
      assert.equal(
        (
          interpreter.evaluate(
            new ComparisonOperation(
              "Same",
              new NumberPrimitive(3.4),
              new NumberPrimitive(4),
            ),
          ) as YuValue
        ).toJSON(),
        false,
      );
      assert.equal(
        (
          interpreter.evaluate(
            new ComparisonOperation(
              "Same",
              new NumberPrimitive(3),
              new StringPrimitive("3"),
            ),
          ) as YuValue
        ).toJSON(),
        false,
      );
      assert.equal(
        (
          interpreter.evaluate(
            new ComparisonOperation(
              "Same",
              new NumberPrimitive(3),
              new StringPrimitive("4"),
            ),
          ) as YuValue
        ).toJSON(),
        false,
      );
    });
    it("NotSame Operator", () => {
      assert.equal(
        (
          interpreter.evaluate(
            new ComparisonOperation(
              "NotSame",
              new NumberPrimitive(3.4),
              new NumberPrimitive(3.4),
            ),
          ) as YuValue
        ).toJSON(),
        false,
      );
      assert.equal(
        (
          interpreter.evaluate(
            new ComparisonOperation(
              "NotSame",
              new NumberPrimitive(3.4),
              new NumberPrimitive(4),
            ),
          ) as YuValue
        ).toJSON(),
        true,
      );
      assert.equal(
        (
          interpreter.evaluate(
            new ComparisonOperation(
              "NotSame",
              new NumberPrimitive(3),
              new StringPrimitive("3"),
            ),
          ) as YuValue
        ).toJSON(),
        true,
      );
      assert.equal(
        (
          interpreter.evaluate(
            new ComparisonOperation(
              "NotSame",
              new NumberPrimitive(3),
              new StringPrimitive("4"),
            ),
          ) as YuValue
        ).toJSON(),
        true,
      );
    });
    it("GreaterOrEqualThan Operator", () => {
      assert.equal(
        (
          interpreter.evaluate(
            new ComparisonOperation(
              "GreaterOrEqualThan",
              new NumberPrimitive(3.4),
              new NumberPrimitive(3.4),
            ),
          ) as YuValue
        ).toJSON(),
        true,
      );
      assert.equal(
        (
          interpreter.evaluate(
            new ComparisonOperation(
              "GreaterOrEqualThan",
              new NumberPrimitive(3.4),
              new NumberPrimitive(4),
            ),
          ) as YuValue
        ).toJSON(),
        false,
      );
      assert.equal(
        (
          interpreter.evaluate(
            new ComparisonOperation(
              "GreaterOrEqualThan",
              new NumberPrimitive(3),
              new NumberPrimitive(3),
            ),
          ) as YuValue
        ).toJSON(),
        true,
      );
      assert.equal(
        (
          interpreter.evaluate(
            new ComparisonOperation(
              "GreaterOrEqualThan",
              new NumberPrimitive(3),
              new NumberPrimitive(4),
            ),
          ) as YuValue
        ).toJSON(),
        false,
      );
    });
    it("GreaterThan Operator", () => {
      assert.equal(
        (
          interpreter.evaluate(
            new ComparisonOperation(
              "GreaterThan",
              new NumberPrimitive(3.4),
              new NumberPrimitive(3.4),
            ),
          ) as YuValue
        ).toJSON(),
        false,
      );
      assert.equal(
        (
          interpreter.evaluate(
            new ComparisonOperation(
              "GreaterThan",
              new NumberPrimitive(3.4),
              new NumberPrimitive(4),
            ),
          ) as YuValue
        ).toJSON(),
        false,
      );
      assert.equal(
        (
          interpreter.evaluate(
            new ComparisonOperation(
              "GreaterThan",
              new NumberPrimitive(3),
              new NumberPrimitive(3),
            ),
          ) as YuValue
        ).toJSON(),
        false,
      );
      assert.equal(
        (
          interpreter.evaluate(
            new ComparisonOperation(
              "GreaterThan",
              new NumberPrimitive(3),
              new NumberPrimitive(4),
            ),
          ) as YuValue
        ).toJSON(),
        false,
      );
    });
    it("LessOrEqualThan Operator", () => {
      assert.equal(
        (
          interpreter.evaluate(
            new ComparisonOperation(
              "LessOrEqualThan",
              new NumberPrimitive(3.4),
              new NumberPrimitive(3.4),
            ),
          ) as YuValue
        ).toJSON(),
        true,
      );
      assert.equal(
        (
          interpreter.evaluate(
            new ComparisonOperation(
              "LessOrEqualThan",
              new NumberPrimitive(3.4),
              new NumberPrimitive(4),
            ),
          ) as YuValue
        ).toJSON(),
        true,
      );
      assert.equal(
        (
          interpreter.evaluate(
            new ComparisonOperation(
              "LessOrEqualThan",
              new NumberPrimitive(3),
              new NumberPrimitive(3),
            ),
          ) as YuValue
        ).toJSON(),
        true,
      );
      assert.equal(
        (
          interpreter.evaluate(
            new ComparisonOperation(
              "LessOrEqualThan",
              new NumberPrimitive(3),
              new NumberPrimitive(4),
            ),
          ) as YuValue
        ).toJSON(),
        true,
      );
    });
    it("LessThan Operator", () => {
      assert.equal(
        (
          interpreter.evaluate(
            new ComparisonOperation(
              "LessThan",
              new NumberPrimitive(3.4),
              new NumberPrimitive(3.4),
            ),
          ) as YuValue
        ).toJSON(),
        false,
      );
      assert.equal(
        (
          interpreter.evaluate(
            new ComparisonOperation(
              "LessThan",
              new NumberPrimitive(3.4),
              new NumberPrimitive(4),
            ),
          ) as YuValue
        ).toJSON(),
        true,
      );
      assert.equal(
        (
          interpreter.evaluate(
            new ComparisonOperation(
              "LessThan",
              new NumberPrimitive(3),
              new NumberPrimitive(3),
            ),
          ) as YuValue
        ).toJSON(),
        false,
      );
      assert.equal(
        (
          interpreter.evaluate(
            new ComparisonOperation(
              "LessThan",
              new NumberPrimitive(3),
              new NumberPrimitive(4),
            ),
          ) as YuValue
        ).toJSON(),
        true,
      );
    });
    it("refuses to order a number against a string", () => {
      assert.throws(() =>
        interpreter.evaluate(new ComparisonOperation("LessThan", new NumberPrimitive(3), new StringPrimitive("4"))),
      );
    });
  });
  describe("Evaluates LogicalBinaryOperation", () => {
    it("And Operator", () => {
      assert.equal(
        (
          interpreter.evaluate(
            new LogicalBinaryOperation(
              "And",
              new BooleanPrimitive(true),
              new BooleanPrimitive(true),
            ),
          ) as YuValue
        ).toJSON(),
        true,
      );
      assert.equal(
        (
          interpreter.evaluate(
            new LogicalBinaryOperation(
              "And",
              new BooleanPrimitive(true),
              new BooleanPrimitive(false),
            ),
          ) as YuValue
        ).toJSON(),
        false,
      );
      assert.equal(
        (
          interpreter.evaluate(
            new LogicalBinaryOperation(
              "And",
              new BooleanPrimitive(false),
              new BooleanPrimitive(true),
            ),
          ) as YuValue
        ).toJSON(),
        false,
      );
      assert.equal(
        (
          interpreter.evaluate(
            new LogicalBinaryOperation(
              "And",
              new BooleanPrimitive(false),
              new BooleanPrimitive(false),
            ),
          ) as YuValue
        ).toJSON(),
        false,
      );
    });
    it("Or Operator", () => {
      assert.equal(
        (
          interpreter.evaluate(
            new LogicalBinaryOperation(
              "Or",
              new BooleanPrimitive(true),
              new BooleanPrimitive(true),
            ),
          ) as YuValue
        ).toJSON(),
        true,
      );
      assert.equal(
        (
          interpreter.evaluate(
            new LogicalBinaryOperation(
              "Or",
              new BooleanPrimitive(true),
              new BooleanPrimitive(false),
            ),
          ) as YuValue
        ).toJSON(),
        true,
      );
      assert.equal(
        (
          interpreter.evaluate(
            new LogicalBinaryOperation(
              "Or",
              new BooleanPrimitive(false),
              new BooleanPrimitive(true),
            ),
          ) as YuValue
        ).toJSON(),
        true,
      );
      assert.equal(
        (
          interpreter.evaluate(
            new LogicalBinaryOperation(
              "Or",
              new BooleanPrimitive(false),
              new BooleanPrimitive(false),
            ),
          ) as YuValue
        ).toJSON(),
        false,
      );
    });
  });
  describe("Evaluates LogicalUnaryOperation", () => {
    it("Negation Operator", () => {
      assert.equal(
        (
          interpreter.evaluate(
            new LogicalUnaryOperation("Negation", new BooleanPrimitive(true)),
          ) as YuValue
        ).toJSON(),
        false,
      );
      assert.equal(
        (
          interpreter.evaluate(
            new LogicalUnaryOperation("Negation", new BooleanPrimitive(false)),
          ) as YuValue
        ).toJSON(),
        true,
      );
    });
  });
  describe("Evaluates StringOperation", () => {
    it("Concat Operator", () => {
      assert.equal(
        (
          interpreter.evaluate(
            new StringOperation(
              "Concat",
              new StringPrimitive("Hello"),
              new StringPrimitive(" world!"),
            ),
          ) as YuValue
        ).toJSON(),
        "Hello world!",
      );
    });
  });
  describe("Evaluates ListUnaryOperation", () => {
    it("Size Operator", () => {
      assert.equal(
        (
          interpreter.evaluate(
            new ListUnaryOperation(
              "Size",
              new ListPrimitive([
                new StringPrimitive("Hello"),
                new StringPrimitive("world!"),
              ]),
            ),
          ) as YuValue
        ).toJSON(),
        2,
      );
    });
    it("DetectMax Operator", () => {
      assert.equal(
        (
          interpreter.evaluate(
            new ListUnaryOperation(
              "DetectMax",
              new ListPrimitive([
                new NumberPrimitive(2),
                new NumberPrimitive(4),
              ]),
            ),
          ) as YuValue
        ).toJSON(),
        4,
      );
    });
    it("DetectMin Operator", () => {
      assert.equal(
        (
          interpreter.evaluate(
            new ListUnaryOperation(
              "DetectMin",
              new ListPrimitive([
                new NumberPrimitive(2),
                new NumberPrimitive(4),
              ]),
            ),
          ) as YuValue
        ).toJSON(),
        2,
      );
    });
    it("Flatten Operator", () => {
      assert.deepEqual(
        (
          interpreter.evaluate(
            new ListUnaryOperation(
              "Flatten",
              new ListPrimitive([
                new ListPrimitive([new NumberPrimitive(2)]),
                new ListPrimitive([
                  new NumberPrimitive(3),
                  new NumberPrimitive(8),
                ]),
              ]),
            ),
          ) as YuValue
        ).toJSON(),
        [2, 3, 8],
      );
    });
  });
  describe("Evaluates BitwiseBinaryOperation", () => {
    it("BitwiseOr Operator", () => {
      assert.equal(
        (
          interpreter.evaluate(
            new BitwiseBinaryOperation(
              "BitwiseOr",
              new NumberPrimitive(5),
              new NumberPrimitive(1),
            ),
          ) as YuValue
        ).toJSON(),
        5,
      );
    });
    it("BitwiseAnd Operator", () => {
      assert.equal(
        (
          interpreter.evaluate(
            new BitwiseBinaryOperation(
              "BitwiseAnd",
              new NumberPrimitive(5),
              new NumberPrimitive(1),
            ),
          ) as YuValue
        ).toJSON(),
        1,
      );
    });
    it("BitwiseLeftShift Operator", () => {
      assert.equal(
        (
          interpreter.evaluate(
            new BitwiseBinaryOperation(
              "BitwiseLeftShift",
              new NumberPrimitive(5),
              new NumberPrimitive(1),
            ),
          ) as YuValue
        ).toJSON(),
        10,
      );
    });
    it("BitwiseRightShift Operator", () => {
      assert.equal(
        (
          interpreter.evaluate(
            new BitwiseBinaryOperation(
              "BitwiseRightShift",
              new NumberPrimitive(5),
              new NumberPrimitive(1),
            ),
          ) as YuValue
        ).toJSON(),
        2,
      );
    });
    it("BitwiseUnsignedRightShift Operator", () => {
      assert.equal(
        (
          interpreter.evaluate(
            new BitwiseBinaryOperation(
              "BitwiseUnsignedRightShift",
              new NumberPrimitive(5),
              new NumberPrimitive(1),
            ),
          ) as YuValue
        ).toJSON(),
        2,
      );
    });
    it("BitwiseXor Operator", () => {
      assert.equal(
        (
          interpreter.evaluate(
            new BitwiseBinaryOperation(
              "BitwiseXor",
              new NumberPrimitive(5),
              new NumberPrimitive(1),
            ),
          ) as YuValue
        ).toJSON(),
        4,
      );
    });
  });
  describe("Evaluates BitwiseUnaryOperator", () => {
    it("BitwiseNot Operator", () => {
      assert.equal(
        (
          interpreter.evaluate(
            new BitwiseUnaryOperation("BitwiseNot", new NumberPrimitive(5)),
          ) as YuValue
        ).toJSON(),
        -6,
      );
    });
  });
  describe("Evaluates Application", () => {
    beforeEach(() => {
      interpreter = new Interpreter(bareLanguage(), [
        new Function(new SymbolPrimitive("f"), [
          new Equation(
            [new LiteralPattern(new NumberPrimitive(3))],
            new UnguardedBody(
              new Sequence([new Return(new NumberPrimitive(6))]),
            ),
            new Return(new NumberPrimitive(6)),
          ),
          new Equation(
            [new VariablePattern(new SymbolPrimitive("y"))],
            new UnguardedBody(
              new Sequence([
                new Return(
                  new ArithmeticBinaryOperation(
                    "Plus",
                    new SymbolPrimitive("y"),
                    new NumberPrimitive(3),
                  ),
                ),
              ]),
            ),
            new Return(
              new ArithmeticBinaryOperation(
                "Plus",
                new SymbolPrimitive("y"),
                new NumberPrimitive(3),
              ),
            ),
          ),
        ]),
      ]);
    });
    it("Lambda + currified Application", () => {
      const lambda = new Lambda(
        [
          new VariablePattern(new SymbolPrimitive("x")),
          new VariablePattern(new SymbolPrimitive("y")),
          new VariablePattern(new SymbolPrimitive("z")),
        ],
        new ArithmeticBinaryOperation(
          "Plus",
          new ArithmeticBinaryOperation(
            "Plus",
            new SymbolPrimitive("x"),
            new SymbolPrimitive("y"),
          ),
          new SymbolPrimitive("z"),
        ),
      );
      const app1 = new Application(lambda, new NumberPrimitive(1));
      const app2 = new Application(app1, new NumberPrimitive(2));
      const app3 = new Application(app2, new NumberPrimitive(3));
      assert.equal((interpreter.evaluate(app3) as YuValue).toJSON(), 6);
    });
    it("Application of Function", () => {
      const app1 = new Application(
        new SymbolPrimitive("f"),
        new NumberPrimitive(3),
      );
      assert.equal((interpreter.evaluate(app1) as YuValue).toJSON(), 6);
    });
  });
  describe("Evaluates Composition", () => {
    beforeEach(() => {
      interpreter = new Interpreter(
        bareLanguage(),
        [
          new Function(new SymbolPrimitive("doble"), [
            new Equation(
              [new VariablePattern(new SymbolPrimitive("x"))],
              new UnguardedBody(
                new Sequence([
                  new Return(
                    new ArithmeticBinaryOperation(
                      "Multiply",
                      new SymbolPrimitive("x"),
                      new NumberPrimitive(2),
                    ),
                  ),
                ]),
              ),
              new Return(
                new ArithmeticBinaryOperation(
                  "Multiply",
                  new SymbolPrimitive("x"),
                  new NumberPrimitive(2),
                ),
              ),
            ),
          ]),
          new Function(new SymbolPrimitive("cuadrado"), [
            new Equation(
              [new VariablePattern(new SymbolPrimitive("x"))],
              new UnguardedBody(
                new Sequence([
                  new Return(
                    new ArithmeticBinaryOperation(
                      "Power",
                      new SymbolPrimitive("x"),
                      new NumberPrimitive(2),
                    ),
                  ),
                ]),
              ),
              new Return(
                new ArithmeticBinaryOperation(
                  "Power",
                  new SymbolPrimitive("x"),
                  new NumberPrimitive(2),
                ),
              ),
            ),
          ]),
        ],
        { debug: true },
      );
    });
    it("Composition (cuadrado . doble) 2 should be 16", () => {
      const fog = new CompositionExpression(
        new SymbolPrimitive("cuadrado"),
        new SymbolPrimitive("doble"),
      );
      const app = new Application(fog, new NumberPrimitive(2));
      const res = interpreter.evaluate(app);
      assert.equal((res as YuValue).toJSON(), 16);
    });
  });
  describe("Evaluates TypeCast", () => {
    it("Type casting of number 2 to string should be '2'", () => {
      const res = interpreter.evaluate(
        new TypeCast(new NumberPrimitive(2), new SimpleType("String", [])),
      );
      assert.equal((res as YuValue).toJSON(), "2");
    });
  });
  describe("Evaluates Range Expression", () => {
    it("Evaluates [1..5] to full range", () => {
      const range = new RangeExpression(
        new NumberPrimitive(1),
        new NumberPrimitive(5),
      );
      assert.deepEqual(
        (interpreter.evaluate(range) as YuValue).toJSON(),
        [1, 2, 3, 4, 5],
      );
    });
    it("Evaluates [0,0.5..2] to full range", () => {
      const range = new RangeExpression(
        new NumberPrimitive(0),
        new NumberPrimitive(2),
        new NumberPrimitive(0.5),
      );
      assert.deepEqual(
        (interpreter.evaluate(range) as YuValue).toJSON(),
        [0, 0.5, 1, 1.5, 2],
      );
    });
    it("Evaluates [1..] lazily", () => {
      interpreter = new Interpreter(bareLanguage({ evaluation: "lazy" }), []);
      const range = new RangeExpression(new NumberPrimitive(1));
      const evaluatedList = interpreter.evaluate(range);
      if (!isLazyList(evaluatedList))
        assert.fail("Evaluated list should be LazyList");

      const kernel = new YukigoKernel(
        new InterpreterVisitor(new RuntimeContext({ lazyLoading: true })),
      );
      const step1 = kernel.run(evaluatedList.step()) as LazyStepResult;
      assert.equal((step1.head as YuValue).toJSON(), 1);
      const step2 = kernel.run(step1.tail!.step()) as LazyStepResult;
      assert.equal((step2.head as YuValue).toJSON(), 2);
    });
  });

  describe("Immutability Configuration", () => {
    it("Should allow variable reassignment when mutability is enabled (default)", () => {
      const ast = [
        new Variable(new SymbolPrimitive("x"), new NumberPrimitive(5)),
        new Assignment(new SymbolPrimitive("x"), new NumberPrimitive(10)),
      ];
      interpreter = new Interpreter(bareLanguage({ mutability: true }), ast);

      // Should not throw
      assert.doesNotThrow(() => {
        interpreter.evaluate(new SymbolPrimitive("x"));
      });
    });

    it("Should throw when attempting variable reassignment with mutability disabled", () => {
      const ast = [
        new Variable(new SymbolPrimitive("x"), new NumberPrimitive(5)),
      ];
      interpreter = new Interpreter(bareLanguage({ mutability: false }), ast);

      // Attempting reassignment should throw
      assert.throws(() => {
        interpreter.evaluate(
          new Assignment(new SymbolPrimitive("x"), new NumberPrimitive(10)),
        );
      }, /Cannot reassign variable 'x': mutability is disabled/);
    });

    it("Should throw when attempting assignment operation with mutability disabled", () => {
      const ast = [
        new Variable(new SymbolPrimitive("x"), new NumberPrimitive(5)),
      ];
      interpreter = new Interpreter(bareLanguage({ mutability: false }), ast);

      // Attempting assignment operation should throw
      assert.throws(() => {
        interpreter.evaluate(
          new AssignOperation("Assign", new SymbolPrimitive("x"), new NumberPrimitive(3)),
        );
      }, /Cannot reassign variable 'x': mutability is disabled/);
    });
  });
});
