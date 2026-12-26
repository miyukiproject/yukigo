import {
  bounded,
  numericCast,
  YuBoolean,
  YuNumber,
  type YuValue,
  type Display,
  decimal,
  type NumericDomainSpec,
  real,
  unbounded,
  type ValueSemantics,
  type Analyzer,
  type AnalysisResult,
  type InspectionRule,
  MulangAdapter,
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
const OVERRIDABLE = ["mutability", "openObjects", "implicitSelf", "maxCallDepth", "linearization"] as const;

/** The settings a fixture's `config` can set over the language's `values` semantics, under the same name. */
const VALUE_OVERRIDABLE = ["sequenceEquality", "stringIdentity", "stringPlus"] as const;

/** C's truthiness, the fixture option `truthy: "c"`: a number is true unless zero, nil is false. */
const cTruthy = (value: YuValue): boolean | undefined => {
  if (value instanceof YuNumber) {
    return value.value !== 0;
  }
  return value.isNil ? false : undefined;
};

/** Python's text for nil and booleans, the fixture option `display: "python"`; the core writes the rest. */
const pythonDisplay: Display = (value) => {
  if (value instanceof YuBoolean) {
    return value.value ? "True" : "False";
  }
  return value.isNil ? "None" : undefined;
};

/** A domain from its factory call, as a fixture writes it: `bounded(16, unsigned)`, `real(single)`. */
function domainOf(call: string): NumericDomainSpec {
  const match = /^(\w+)\(([^)]*)\)$/.exec(call.trim());
  if (match === null) {
    throw new Error(`Unknown numeric type ${call}`);
  }
  const [, factory, rawArgs] = match;
  const args = rawArgs.split(",").map((a) => a.trim());
  const factories: Record<string, () => NumericDomainSpec> = {
    bounded: () => bounded(Number(args[0]), { unsigned: args[1] === "unsigned" }),
    unbounded: () => unbounded(),
    real: () => real({ single: args[0] === "single" }),
    decimal: () => decimal(Number(args[0])),
  };
  const make = factories[factory] as (() => NumericDomainSpec) | undefined;
  if (make === undefined) {
    throw new Error(`Unknown numeric factory ${factory}`);
  }
  return make();
}

/** The fixture's numbers: `numbers` by factory calls, or `numericPrecision` as one `decimal` type. */
function numbersOf(config: FixtureConfig): ValueSemantics["numbers"] {
  if (config.numbers !== undefined) {
    const { types, literals, promotion, showRealPoint } = config.numbers;
    return { types: Object.fromEntries(Object.entries(types).map(([name, call]) => [name, domainOf(call)])), literals, promotion, showRealPoint };
  }
  if (config.numericPrecision !== undefined) {
    return { types: { Number: decimal(config.numericPrecision) }, literals: { integer: "Number", real: "Number" } };
  }
  return undefined;
}

/** The fixture's `config` over the language's semantics. `outputMode` is a run option instead. */
function withFixtureSemantics(
  language: LanguageDefinition,
  config: FixtureConfig,
): LanguageDefinition {
  const { semantics } = language;
  const overrides = Object.fromEntries(
    OVERRIDABLE.filter((key) => config[key] !== undefined).map((key) => [key, config[key]]),
  );
  const numbers = numbersOf(config);
  const values = {
    ...Object.fromEntries(VALUE_OVERRIDABLE.filter((key) => config[key] !== undefined).map((key) => [key, config[key]])),
    ...(numbers === undefined ? {} : { numbers }),
    ...(config.casts === undefined ? {} : { cast: numericCast(config.casts) }),
    ...(config.truthy === undefined ? {} : { truthy: cTruthy }),
  };
  return {
    ...language,
    semantics: {
      ...semantics,
      ...overrides,
      values: { ...semantics.values, ...values },
      evaluation: evaluationOf(config, semantics),
      ...(config.display === undefined ? {} : { display: pythonDisplay }),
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

const mulang = new MulangAdapter();

/**
 * A fixture's expectation is Mumuki's, in Mulang's names (`HasBinding`,
 * `HasUsage`...): the adapter gives the analyzer's. A fixture writes negation
 * as `expected: false`, which a `Not:` the adapter finds turns around.
 */
const analyzerRule = (rule: InspectionRule): InspectionRule => {
  const translated = mulang.translateMulangInspection({ inspection: rule.inspection, binding: rule.binding ?? "*", args: rule.args ?? [] });
  return { ...translated, expected: rule.expected === translated.expected };
};

/** Runs a fixture through its language's definition: the core assembles everything. */
function runWithLanguage(run: FixtureRun): ExecutionResult {
  const { fixture, guideFixtures, index, guideConfig, analyzer } = run;
  const config = fixture.config ?? {};
  const language = withFixtureSemantics(guideConfig.language(fixture), config);

  const solution = language.syntax.parse(fixture.solution ?? "");
  const analysis = analyzer.analyze(solution, fixture.expectations.map(analyzerRule));

  const subject = prepareSubjectCode(fixture, guideFixtures, index, guideConfig);
  const program = language.syntax.parse(subject);
  assertChecks(language, program);
  const testCode = prepareTestCode(fixture, guideFixtures, index, guideConfig);
  if (testCode.trim() === "") {
    return { analysis, testReports: [] };
  }

  const tests = language.syntax.parse(testCode, { program });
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
