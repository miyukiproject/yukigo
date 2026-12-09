import { expect } from "chai";
import {
  Equation,
  Fact,
  Goal,
  LiteralPattern,
  LogicConstraint,
  type Pattern,
  Query,
  Rule,
  Sequence,
  SymbolPrimitive,
  UnguardedBody,
  VariablePattern,
} from "yukigo-ast";
import { createGlobalEnv } from "../../src/interpreter/utils.js";
import { LogicEngine } from "../../src/interpreter/components/logic/LogicEngine.js";
import { RuntimeContext } from "../../src/interpreter/components/RuntimeContext.js";
import { YukigoKernel } from "../../src/interpreter/components/kernel/index.js";
import { InterpreterVisitor } from "../../src/interpreter/components/evaluators/index.js";
import type { ConstantTerm } from "../../src/interpreter/components/logic/LogicTerm.js";
import {
  type LogicResult,
  RuntimePredicate,
} from "../../src/interpreter/primitives/index.js";

const s = (val: string) => new SymbolPrimitive(val);
const lit = (val: string) => new LiteralPattern(s(val));
const v = (name: string) => new VariablePattern(s(name));
const goal = (id: string, args: Pattern[]) =>
  new LogicConstraint(new Goal(s(id), args));

// parent(zeus, ares). parent(zeus, athena).
// sibling(X, Y) :- parent(Z, X), parent(Z, Y).
const parent = new RuntimePredicate("parent", [
  new Fact(s("parent"), [lit("zeus"), lit("ares")]),
  new Fact(s("parent"), [lit("zeus"), lit("athena")]),
]);
const sibling = new RuntimePredicate("sibling", [
  new Rule(s("sibling"), [
    new Equation(
      [v("X"), v("Y")],
      new UnguardedBody(
        new Sequence([goal("parent", [v("Z"), v("X")]), goal("parent", [v("Z"), v("Y")])]),
      ),
    ),
  ]),
]);

describe("Answer variables", () => {
  let engine: LogicEngine;
  let kernel: YukigoKernel;

  beforeEach(() => {
    const context = new RuntimeContext({ debug: false, outputMode: "all" });
    context.setEnv(createGlobalEnv());
    context.define("parent", parent);
    context.define("sibling", sibling);
    const evaluator = new InterpreterVisitor(context);
    engine = new LogicEngine(evaluator, context);
    kernel = new YukigoKernel(evaluator, "all");
  });

  const answers = (...goals: LogicConstraint[]): LogicResult[] =>
    kernel.run(engine.solveQuery(new Query(goals))) as LogicResult[];

  const names = (result: LogicResult): string[] =>
    [...result.solutions.keys()].map(String).sort();

  it("an answer has only the query's variables", () => {
    const results = answers(goal("sibling", [lit("ares"), v("S")]));
    expect(results).to.not.be.empty;
    for (const result of results) expect(names(result)).to.deep.equal(["S"]);
  });

  it("a ground query has an answer with no variables", () => {
    const results = answers(goal("sibling", [lit("ares"), lit("athena")]));
    expect(results).to.have.lengthOf(1);
    expect(names(results[0])).to.deep.equal([]);
  });

  it("a query variable named like a clause variable keeps its own value", () => {
    const results = answers(goal("sibling", [lit("ares"), v("X")]));
    for (const result of results) expect(names(result)).to.deep.equal(["X"]);
    const values = results.map((r) => (r.solutions.get("X") as ConstantTerm).value.toJSON());
    expect(values).to.include.members(["ares", "athena"]);
  });

  it("variables shared by several goals of the query are all answered", () => {
    const results = answers(goal("parent", [v("P"), v("C")]), goal("sibling", [v("C"), v("S")]));
    expect(results).to.not.be.empty;
    for (const result of results) expect(names(result)).to.deep.equal(["C", "P", "S"]);
  });
});
