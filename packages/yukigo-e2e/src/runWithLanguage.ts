import {
  type Analyzer,
  type AnalysisResult,
  type LanguageDefinition,
  type RunOptions,
  type TestReport,
  Tester,
} from "yukigo";
import type { AST } from "yukigo-ast";
import type { DefinedGuide, GuideConfig } from "./guides.js";
import { prepareSubjectCode, prepareTestCode } from "./prepareCode.js";
import type { ExerciseFixture } from "./types.js";

/** What running one fixture needs. */
export interface FixtureRun<Guide extends GuideConfig = GuideConfig> {
  fixture: ExerciseFixture;
  guideFixtures: ExerciseFixture[];
  index: number;
  guideConfig: Guide;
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

/** The fixture's `config` over the language's semantics. `outputMode` is a run option instead. */
function withFixtureSemantics(
  language: LanguageDefinition,
  config: FixtureConfig,
): LanguageDefinition {
  const { semantics } = language;
  return {
    ...language,
    semantics: {
      ...semantics,
      evaluation: evaluationOf(config, semantics),
      mutability: config.mutability ?? semantics.mutability,
      numericPrecision: config.numericPrecision ?? semantics.numericPrecision,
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
export function runWithLanguage(run: FixtureRun<DefinedGuide>): {
  analysis: AnalysisResult[];
  testReports: TestReport[];
} {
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
