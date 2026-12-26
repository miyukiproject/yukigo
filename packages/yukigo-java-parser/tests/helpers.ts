import { Interpreter, type TestReport, Tester } from "yukigo";
import { java } from "../src/index.js";

/** Evaluates a Java expression against a program, as JSON. */
export const evaluate = (program: string, expression: string): unknown => {
  const ast = java.syntax.parse(program);
  return new Interpreter(java, ast).evaluate(java.syntax.parseExpression(expression, { program: ast })).toJSON();
};

/** Runs a program's `main`, then evaluates a Java expression against it, as JSON. */
export const runThenEvaluate = (program: string, expression: string): unknown => {
  const ast = java.syntax.parse(program);
  const interpreter = new Interpreter(java, ast);
  interpreter.run();
  return interpreter.evaluate(java.syntax.parseExpression(expression, { program: ast })).toJSON();
};

/** Evaluates several expressions against one run of a program, so static state carries over. */
export const evaluateAll = (program: string, expressions: string[]): unknown[] => {
  const ast = java.syntax.parse(program);
  const interpreter = new Interpreter(java, ast);
  return expressions.map((e) => interpreter.evaluate(java.syntax.parseExpression(e, { program: ast })).toJSON());
};

const leaves = (report: TestReport): TestReport[] =>
  report.children === undefined || report.children.length === 0 ? [report] : report.children.flatMap(leaves);

/** Runs the JUnit test classes of `tests` against `program`: each test's name and status. */
export const runTests = (program: string, tests: string): Record<string, string> => {
  const subject = java.syntax.parse(program);
  const testAst = java.syntax.parse(tests, { program: subject });
  const reports = new Tester(java, [...subject, ...testAst]).test(testAst).flatMap(leaves);
  return Object.fromEntries(reports.map((r) => [r.name, r.status]));
};

/** A class with one static method `f` whose body is `body`, returning `type`. */
export const method = (type: string, body: string, members = ""): string =>
  `class M { ${members} static ${type} f() { ${body} } }`;
