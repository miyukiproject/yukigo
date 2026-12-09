import {
  AST,
  ASTNode,
  Expression,
  Sequence,
  Test,
  TestGroup,
  TraverseVisitor,
} from "yukigo-ast";
import { Interpreter } from "../interpreter/index.js";
import { FailedAssert } from "../interpreter/components/TestRunner.js";
import {
  DefaultConfiguration,
} from "../interpreter/components/RuntimeContext.js";
import { UnexpectedNode } from "../interpreter/errors.js";
import { InterpreterConfig } from "../utils/helpers.js";
import {
  isLanguageDefinition,
  type LanguageDefinition,
  type RunOptions,
} from "../language/index.js";

export type TestStatus = "passed" | "failed" | "error";

export interface TestReport {
  name: string;
  status: TestStatus;
  message?: string;
  duration?: number;
  children?: TestReport[];
}

/** A fresh interpreter for the program under test, one per test. */
type InterpreterFactory = () => Interpreter;

class TestExecutor extends TraverseVisitor {
  public report: TestReport | null = null;

  /**
   * @param parentGroupStatements Declarations of the enclosing groups.
   * @param parentSetups Setups of the enclosing groups, outermost first.
   */
  constructor(
    private readonly newInterpreter: InterpreterFactory,
    private readonly parentGroupStatements: ASTNode[] = [],
    private readonly parentSetups: Sequence[] = [],
  ) {
    super();
  }

  visitTest(node: Test): void {
    const interpreter = this.newInterpreter();
    for (const stmt of this.parentGroupStatements) {
      if (!(stmt instanceof Test) && !(stmt instanceof TestGroup)) {
        interpreter.evaluate(stmt);
      }
    }

    const name = this.evaluateName(interpreter, node.name);
    const start = Date.now();

    try {
      this.runSetups(interpreter);
      interpreter
        .getContext()
        .dispatchHook("beforeEachTest", interpreter, node);

      interpreter.evaluate(node);

      interpreter
        .getContext()
        .dispatchHook("afterEachTest", interpreter, node);

      this.report = {
        name,
        status: "passed",
        duration: Date.now() - start,
      };
    } catch (error) {
      this.report = this.handleError(name, start, error);
    }
  }

  visitTestGroup(node: TestGroup): void {
    const interpreter = this.newInterpreter();
    const name = this.evaluateName(interpreter, node.name);
    const start = Date.now();

    try {
      const children: TestReport[] = [];
      const nonTestStmts = node.group.statements.filter(
        (stmt) => !(stmt instanceof Test) && !(stmt instanceof TestGroup),
      );

      for (const stmt of node.group.statements) {
        if (stmt instanceof Test || stmt instanceof TestGroup) {
          const visitor = new TestExecutor(
            this.newInterpreter,
            [...this.parentGroupStatements, ...nonTestStmts],
            this.setupsWithin(node),
          );
          stmt.accept(visitor);
          if (visitor.report) children.push(visitor.report);
        }
      }

      const anyFailed = children.some((c) => c.status !== "passed");
      this.report = {
        name,
        status: anyFailed ? "failed" : "passed",
        duration: Date.now() - start,
        children,
      };
    } catch (error) {
      this.report = this.handleError(name, start, error);
    }
  }

  /** Runs the setups of the enclosing groups, outermost first. */
  private runSetups(interpreter: Interpreter): void {
    this.parentSetups.forEach((setup) => interpreter.evaluate(setup));
  }

  /** The setups a test inside `group` runs: the enclosing ones, then the group's. */
  private setupsWithin(group: TestGroup): Sequence[] {
    return group.setup === undefined
      ? this.parentSetups
      : [...this.parentSetups, group.setup];
  }

  private evaluateName(interpreter: Interpreter, nameExpr: Expression): string {
    try {
      return String(interpreter.evaluate(nameExpr));
    } catch {
      return "Unknown Test";
    }
  }

  private handleError(name: string, start: number, error: unknown): TestReport {
    const duration = Date.now() - start;
    if (error instanceof FailedAssert)
      return { name, status: "failed", message: error.message, duration };

    console.error(error);
    const message = error instanceof Error ? error.message : String(error);
    return { name, status: "error", message, duration };
  }

  public fallback(node: ASTNode): void {
    throw new UnexpectedNode(node.constructor.name, "TestExecutor");
  }
}

/**
 * The Tester class provides a high-level API for executing test nodes
 * (Tests and TestGroups) within an AST and generating a detailed report.
 */
export class Tester {
  private readonly newInterpreter: InterpreterFactory;

  /**
   * @param language The language of the program and its tests.
   * @param program The user's program and tests, as `syntax.parse` returns them.
   */
  constructor(
    language: LanguageDefinition,
    program: AST,
    options?: Partial<RunOptions>,
  );
  /**
   * @deprecated Pass a `LanguageDefinition` instead.
   * @param ast The whole program, prelude included.
   */
  constructor(ast: AST, config?: Partial<InterpreterConfig>);
  constructor(
    first: LanguageDefinition | AST,
    second: AST | Partial<InterpreterConfig> = DefaultConfiguration,
    options: Partial<RunOptions> = {},
  ) {
    if (isLanguageDefinition(first)) {
      const program = second as AST;
      this.newInterpreter = () => new Interpreter(first, program, options);
    } else {
      const config = second as Partial<InterpreterConfig>;
      // eslint-disable-next-line @typescript-eslint/no-deprecated -- the deprecated Tester signature needs the deprecated Interpreter one
      this.newInterpreter = () => new Interpreter(first, config);
    }
  }

  /**
   * Executes all Test and TestGroup nodes found at the top level of the provided AST.
   * @param nodes The AST (or subset of nodes) to scan for tests.
   * @returns An array of TestReport objects for each top-level test/group.
   */
  public test(nodes: AST): TestReport[] {
    const reports: TestReport[] = [];

    for (const node of nodes) {
      if (!node.is(Test) && !node.is(TestGroup)) continue;

      const visitor = new TestExecutor(this.newInterpreter);
      node.accept(visitor);

      if (visitor.report) reports.push(visitor.report);
    }
    return reports;
  }
}
