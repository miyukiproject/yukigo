import { Analyzer, Tester, MulangAdapter, type AnalysisResult, type TestReport } from "yukigo";
import { ExerciseFixture } from "./types.js";
import { type GuideConfig, type HandAssembledGuide, isDefinedGuide } from "./guides.js";
import {
  extractIndividualTests,
  prepareSubjectCode,
  prepareTestCode,
} from "./prepareCode.js";
import { createWollokTestConfig } from "yukigo-wollok-parser";
import { type FixtureRun, runWithLanguage } from "./runWithLanguage.js";

const mulangAdapter = new MulangAdapter();

export interface ExecutionResult {
  analysis: AnalysisResult[];
  testReports: TestReport[];
}

export function runFixture(
  fixture: ExerciseFixture,
  guideFixtures: ExerciseFixture[],
  index: number,
  guideConfig: GuideConfig,
  analyzer: Analyzer,
): ExecutionResult {
  const run = { fixture, guideFixtures, index, analyzer };
  if (!isDefinedGuide(guideConfig)) {
    return runAssembledByHand({ ...run, guideConfig });
  }
  if (fixture.solution === null) {
    return { analysis: [], testReports: [] };
  }
  return runWithLanguage({ ...run, guideConfig });
}

/** The old path: the guide assembles its language by hand. */
function runAssembledByHand(run: FixtureRun<HandAssembledGuide>): ExecutionResult {
  const { fixture, guideFixtures, index, guideConfig, analyzer } = run;
  if (!fixture.solution) return { analysis: [], testReports: [] };
  // Step 1: static analysis — student solution alone, no extras
  const studentAst = guideConfig.studentParser.parse(fixture.solution);
  const expectations = Array.isArray(fixture.expectations)
    ? (fixture.expectations as any[])
    : typeof fixture.expectations === "string"
    ? mulangAdapter.translateMulangExpectations(fixture.expectations)
    : [];

  const analysis = analyzer.analyze(studentAst as any, expectations);

  // Step 2: dynamic tests — full code (guide extras + resolved templates + solution)
  const subjectCode = prepareSubjectCode(
    fixture,
    guideFixtures,
    index,
    guideConfig,
  );
  const subjectAst = guideConfig.parser.parse(subjectCode);

  const testCode = prepareTestCode(fixture, guideFixtures, index, guideConfig);
  const testReports: TestReport[] = [];

  if (testCode.trim()) {
    const testsAst = guideConfig.studentParser.parse(testCode);
    const testNodes = extractIndividualTests(testsAst);
    const testsHooks =
      fixture.language === "wollok" ? createWollokTestConfig(testsAst) : null;
    const config = {
      ...guideConfig.interpreterConfig,
      ...fixture.config,
      hooks:
        guideConfig.interpreterConfig.hooks && testsHooks
          ? [
              {
                ...guideConfig.interpreterConfig.hooks[0],
                beforeEachTest: testsHooks.beforeEachTest,
              },
            ]
          : [],
    };

    for (const node of testNodes) {
      const tester = new Tester([...subjectAst, ...testsAst], config);
      testReports.push(...tester.test([node] as any));
    }
  }

  return { analysis, testReports };
}

