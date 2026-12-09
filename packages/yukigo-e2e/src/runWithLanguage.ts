import {
  type Analyzer,
  type AnalysisResult,
  type LanguageDefinition,
  type RunOptions,
  type TestReport,
  Tester,
} from "yukigo";
import type { GuideConfig } from "./guides.js";
import { prepareSubjectCode, prepareTestCode } from "./prepareCode.js";
import type { ExerciseFixture } from "./types.js";

/** What running one fixture needs. */
export interface FixtureRun {
  fixture: ExerciseFixture;
  guideFixtures: ExerciseFixture[];
  index: number;
  guideConfig: GuideConfig;
  analyzer: Analyzer;
}

type Semantics = LanguageDefinition["semantics"];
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

/** Runs a fixture through its language's definition: the core assembles everything. */
export function runWithLanguage(
  run: FixtureRun,
  definition: LanguageDefinition,
): { analysis: AnalysisResult[]; testReports: TestReport[] } {
  const { fixture, guideFixtures, index, guideConfig, analyzer } = run;
  const config = fixture.config ?? {};
  const language = withFixtureSemantics(definition, config);

  const solution = language.syntax.parse(fixture.solution ?? "");
  const analysis = analyzer.analyze(solution, fixture.expectations);

  const subject = prepareSubjectCode(fixture, guideFixtures, index, guideConfig);
  const program = language.syntax.parse(subject);
  const testCode = prepareTestCode(fixture, guideFixtures, index, guideConfig);
  if (testCode.trim() === "") {
    return { analysis, testReports: [] };
  }

  const tests = language.syntax.parse(testCode);
  const options: Partial<RunOptions> = { outputMode: config.outputMode };
  const testReports = tests.flatMap((node) =>
    new Tester(language, [...program, ...tests], options).test([node]),
  );
  return { analysis, testReports };
}
