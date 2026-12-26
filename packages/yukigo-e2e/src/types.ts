// src/types.ts
import { z } from "zod";
import { InspectionRule } from "yukigo";

export const InspectionRuleSchema: z.ZodType<InspectionRule> = z.object({
  inspection: z.string(),
  args: z.array(z.string()).default([]),
  expected: z.boolean(),
  binding: z.string().optional(),
});

export const ExerciseFixtureSchema = z.object({
  id: z.number(),
  guideId: z.number(),
  lesson: z.string(),
  language: z.enum(["haskell", "prolog", "wollok", "toy"]),
  solution: z.string().nullable(),
  extra: z.string().nullable(),
  test: z.string().nullable(),
  expectations: z.array(InspectionRuleSchema),
  /**
   * Names of tests that must not pass (they fail or end in an error). Lets a
   * fixture check that a failing test is reported as such, not only that
   * passing ones pass. A name is listed once for each test with that name
   * that must not pass.
   */
  failingTests: z.array(z.string()).optional(),
  /**
   * Interpreter options this fixture runs with, over its language's defaults.
   * Lets one program be checked under different semantic policies.
   */
  config: z
    .object({
      lazyLoading: z.boolean(),
      mutability: z.boolean(),
      outputMode: z.enum(["first", "all", "stream"]),
      numericPrecision: z.number().int().nonnegative(),
    })
    .partial()
    .optional(),
});

export type ExerciseFixture = z.infer<typeof ExerciseFixtureSchema>;
