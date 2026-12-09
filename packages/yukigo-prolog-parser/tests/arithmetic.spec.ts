import { expect } from "chai";
import {
  ArithmeticBinaryOperation,
  AssignOperation,
  type Expression,
  LogicConstraint,
  NumberPrimitive,
  Rule,
  UnguardedBody,
} from "yukigo-ast";
import { YukigoPrologParser } from "../src/index.js";

const SYMBOLS: Record<string, string> = { Plus: "+", Minus: "-", Multiply: "*", Divide: "/" };

/** Writes an arithmetic expression with every operation in parentheses. */
const render = (expr: Expression): string => {
  if (expr instanceof NumberPrimitive) return String(expr.value);
  if (expr instanceof ArithmeticBinaryOperation) {
    return `(${render(expr.left)} ${SYMBOLS[expr.operator]} ${render(expr.right)})`;
  }
  throw new Error(`Unexpected ${expr.constructor.name}`);
};

describe("Arithmetic associativity", () => {
  const parser = new YukigoPrologParser("");

  /** The grouping of `e` in `r(X) :- X is e.` */
  const grouping = (e: string): string => {
    const rule = parser.parse(`r(X) :- X is ${e}.`).at(-1) as Rule;
    const body = rule.equations[0].body as UnguardedBody;
    const constraint = body.sequence.statements[0] as LogicConstraint;
    return render((constraint.expression as AssignOperation).right);
  };

  it("groups subtraction to the left", () => {
    expect(grouping("6 - 1 - 2")).to.equal("((6 - 1) - 2)");
  });

  it("groups division to the left", () => {
    expect(grouping("8 / 2 / 2")).to.equal("((8 / 2) / 2)");
  });

  it("groups a mix of addition and subtraction to the left", () => {
    expect(grouping("10 - 2 + 3")).to.equal("((10 - 2) + 3)");
  });

  it("keeps multiplication tighter than subtraction", () => {
    expect(grouping("10 - 2 * 3 - 1")).to.equal("((10 - (2 * 3)) - 1)");
  });

  it("keeps the grouping of parentheses", () => {
    expect(grouping("6 - (1 - 2)")).to.equal("(6 - (1 - 2))");
  });
});
