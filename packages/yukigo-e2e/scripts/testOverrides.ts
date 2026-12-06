import type { ExerciseFixture } from '../src/types';

/**
 * Edits applied to exercise tests after migrating them, for tests that rely on
 * behaviour yukigo intentionally does not reproduce. Each rule must match at
 * least one test; the migration reports the ones that no longer do.
 */
export interface TestOverride {
  language: ExerciseFixture['language'];
  reason: string;
  pattern: RegExp;
  replacement: (...groups: string[]) => string;
}

const mirror = (target: string) => `new ObjectMirror(target = ${target})`;
const attributeNames = (target: string) =>
  `${mirror(target)}.instanceVariables().map({ v => v.name() })`;

const TO_STRING_REASON =
  'Wollok classic printed attributes in toString (`pepita[energia=100]`); ' +
  'current Wollok prints only the name, so attributes are inspected with ObjectMirror.';

export const TEST_OVERRIDES: TestOverride[] = [
  {
    language: 'wollok',
    reason: TO_STRING_REASON,
    pattern: /assert\.(?:that|equals)\((\w+)\.toString\(\)\.contains\("(\w+)=(\d+)"\)\)/g,
    replacement: (target, attribute, value) =>
      `assert.equals(${value}, ${mirror(target)}.resolve("${attribute}"))`,
  },
  {
    language: 'wollok',
    reason: TO_STRING_REASON,
    pattern: /assert\.that\((\w+)\.toString\(\)\.contains\("(\w+)=([a-zA-Z]\w*)"\)\)/g,
    replacement: (target, attribute, value) =>
      `assert.equals(${value}, ${mirror(target)}.resolve("${attribute}"))`,
  },
  {
    language: 'wollok',
    reason: TO_STRING_REASON,
    pattern: /assert\.(that|notThat)\((\w+)\.toString\(\)\.contains\("(\w+)"\)\)/g,
    replacement: (assertion, target, attribute) =>
      `assert.${assertion}(${attributeNames(target)}.contains("${attribute}"))`,
  },
];

/** Applies every override to the fixture's test, counting matches per rule. */
export function applyTestOverrides(
  fixture: ExerciseFixture,
  matches: Map<TestOverride, number>,
): ExerciseFixture {
  if (!fixture.test) return fixture;
  let test = fixture.test;
  for (const override of TEST_OVERRIDES) {
    if (override.language !== fixture.language) continue;
    test = test.replace(override.pattern, (_match, ...groups: string[]) => {
      matches.set(override, (matches.get(override) ?? 0) + 1);
      return override.replacement(...groups);
    });
  }
  return { ...fixture, test };
}
