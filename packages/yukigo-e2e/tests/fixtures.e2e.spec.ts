import { readdirSync, readFileSync } from "fs";
import { join } from "path";
import { describe, it, expect } from "vitest";
import { Analyzer, DefaultInspectionSet, DefaultSmellsSet } from "yukigo";
import { guideConfigs } from "../src/guides";
import { matches, filterFromEnv } from "../src/filter";
import { runFixture } from "../src/runFixture";
import type { ExerciseFixture } from "../src/types";

const FIXTURES_ROOT = join(__dirname, "../fixtures");
const filter = filterFromEnv();
const analyzer = new Analyzer({ ...DefaultInspectionSet, ...DefaultSmellsSet });

const buildMessage = (content: unknown) => JSON.stringify(content, null, 2);

const countNames = (names: string[]): Map<string, number> => {
  const counts = new Map<string, number>();
  for (const name of names) counts.set(name, (counts.get(name) ?? 0) + 1);
  return counts;
};

for (const language of readdirSync(FIXTURES_ROOT)) {
  if (filter.language && language !== filter.language) continue;
  const guideConfig = guideConfigs[language];

  describe(language, () => {
    for (const file of readdirSync(join(FIXTURES_ROOT, language))) {
      const guideFixtures: ExerciseFixture[] = JSON.parse(
        readFileSync(join(FIXTURES_ROOT, language, file), "utf-8"),
      );

      describe(file.replace(".json", ""), () => {
        guideFixtures.forEach((fixture, index) => {
          if (!matches(fixture, filter)) return;

          it(
            `#${fixture.id} [${fixture.lesson}]`,
            () => {
              const { analysis, testReports } = runFixture(
                fixture,
                guideFixtures,
                index,
                guideConfig,
                analyzer,
              );

              const analysisFailures = analysis.filter((r) => !r.passed);
              expect(
                analysisFailures,
                buildMessage(analysisFailures),
              ).toHaveLength(0);

              const errors = testReports.filter((r) => r.status === "error");
              expect(errors, buildMessage(errors)).toHaveLength(0);
              // Names are counted: two tests may share one, and only one of them fail.
              const failed = countNames(
                testReports.filter((r) => r.status === "failed").map((r) => r.name),
              );
              const mustFail = countNames(fixture.failingTests ?? []);
              const mismatches = [...new Set([...failed.keys(), ...mustFail.keys()])]
                .filter((name) => failed.get(name) !== mustFail.get(name))
                .map((name) => ({
                  name,
                  failed: failed.get(name) ?? 0,
                  expected: mustFail.get(name) ?? 0,
                  reports: testReports.filter((r) => r.name === name),
                }));
              expect(mismatches, buildMessage(mismatches)).toHaveLength(0);
            },
            30000,
          );
        });
      });
    }
  });
}
