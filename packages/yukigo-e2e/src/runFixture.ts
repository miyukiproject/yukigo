import {
  type Analyzer,
  type AnalysisResult,
  type LanguageDefinition,
  type RunOptions,
  type TestReport,
  Tester,
} from "yukigo";
import type { AST } from "yukigo-ast";
import type { GuideConfig } from "./guides.js";
import { prepareSubjectCode, prepareTestCode } from "./prepareCode.js";
import type { ExerciseFixture } from "./types.js";

export interface ExecutionResult {
  analysis: AnalysisResult[];
  testReports: TestReport[];
}

/** What running one fixture needs. */
interface FixtureRun {
  fixture: ExerciseFixture;
  guideFixtures: ExerciseFixture[];
  index: number;
  guideConfig: GuideConfig;
  analyzer: Analyzer;
}

type Semantics = LanguageDefinition["semantics"];

/** The reports of single tests: a group's report stands for its tests. */
const leaves = (report: TestReport): TestReport[] =>
  report.children === undefined || report.children.length === 0
    ? [report]
    : report.children.flatMap(leaves);
type FixtureConfig = NonNullable<ExerciseFixture["config"]>;

const evaluationOf = (config: FixtureConfig, semantics: Semantics): Semantics["evaluation"] => {
  if (config.lazyLoading === undefined) {
    return semantics.evaluation;
  }
  return config.lazyLoading ? "lazy" : "strict";
};

/** The settings a fixture's `config` can set over the language's semantics, under the same name. */
const OVERRIDABLE = ["mutability", "numericPrecision", "openObjects", "implicitSelf", "maxCallDepth", "linearization"] as const;

/** The settings a fixture's `config` can set over the language's `values` semantics, under the same name. */
const VALUE_OVERRIDABLE = ["sequenceEquality", "stringIdentity", "stringPlus"] as const;

/** The fixture's `config` over the language's semantics. `outputMode` is a run option instead. */
function withFixtureSemantics(
  language: LanguageDefinition,
  config: FixtureConfig,
): LanguageDefinition {
  const { semantics } = language;
  const overrides = Object.fromEntries(
    OVERRIDABLE.filter((key) => config[key] !== undefined).map((key) => [key, config[key]]),
  );
  const values = Object.fromEntries(
    VALUE_OVERRIDABLE.filter((key) => config[key] !== undefined).map((key) => [key, config[key]]),
  );
  return {
    ...language,
    semantics: {
      ...semantics,
      ...overrides,
      values: { ...semantics.values, ...values },
      evaluation: evaluationOf(config, semantics),
    },
  };
}

/** Throws if the language's static checks find a problem in the program, prelude included. */
function assertChecks(language: LanguageDefinition, program: AST): void {
  const diagnostics = language.syntax.check?.([...language.prelude.ast, ...program]) ?? [];
  if (diagnostics.length > 0) {
    throw new Error(`Static checks failed:\n${diagnostics.map((d) => d.message).join("\n")}`);
  }
}

/** Runs a fixture through its language's definition: the core assembles everything. */
function runWithLanguage(run: FixtureRun): ExecutionResult {
  const { fixture, guideFixtures, index, guideConfig, analyzer } = run;
  const config = fixture.config ?? {};
  const language = withFixtureSemantics(guideConfig.language(fixture), config);

  const solution = language.syntax.parse(fixture.solution ?? "");
  const analysis = analyzer.analyze(solution, fixture.expectations);

  const subject = prepareSubjectCode(fixture, guideFixtures, index, guideConfig);
  const program = language.syntax.parse(subject);
  assertChecks(language, program);
  const testCode = prepareTestCode(fixture, guideFixtures, index, guideConfig);
  if (testCode.trim() === "") {
    return { analysis, testReports: [] };
  }

  const tests = language.syntax.parse(testCode);
  const options: Partial<RunOptions> = {
    ...guideConfig.runOptions,
    ...(config.outputMode === undefined ? {} : { outputMode: config.outputMode }),
  };
  const testReports = tests.flatMap((node) =>
    new Tester(language, [...program, ...tests], options).test([node]).flatMap(leaves),
  );
  return { analysis, testReports };
}

/** Runs a fixture: the analysis of its solution, and its tests against the guide's code. */
export function runFixture(
  fixture: ExerciseFixture,
  guideFixtures: ExerciseFixture[],
  index: number,
  guideConfig: GuideConfig,
  analyzer: Analyzer,
): ExecutionResult {
  if (fixture.solution === null) {
    return { analysis: [], testReports: [] };
  }
  return runWithLanguage({ fixture, guideFixtures, index, guideConfig, analyzer });
}
