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
  language: z.enum(["haskell", "prolog", "wollok", "java", "toy"]),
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
   * Toy only: source of the prelude the toy language definition carries for
   * this fixture. Lets a fixture check how the core assembles a prelude.
   */
  prelude: z.string().optional(),
  /**
   * Toy only: the toy language definition maps the core's errors to a string
   * naming their context ("toy error: <context>"), so a fixture can check that
   * the core applies a language's error mapping.
   */
  mapErrors: z.boolean().optional(),
  /**
   * Toy only: the method resolvers the toy language configures, in order, by
   * name ("natives", "classes", "class-side" or "toy"). Unset leaves the core's
   * default chain.
   */
  resolvers: z.array(z.enum(["natives", "classes", "class-side", "toy"])).optional(),
  /** Toy only: for the "classes" resolver, the class each value kind maps to. */
  classOf: z.record(z.string(), z.string()).optional(),
  /** Toy only: a string the language uses as its unit value, instead of nil. */
  unit: z.string().optional(),
  /** Toy only: the modules an `import` can name, each with the prelude names it exports. */
  modules: z.record(z.string(), z.array(z.string())).optional(),
  /** Toy only: the logic policies the language runs with. */
  logic: z
    .object({ occursCheck: z.boolean().optional(), unknownPredicate: z.enum(["fail", "error"]).optional() })
    .optional(),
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
      openObjects: z.boolean(),
      implicitSelf: z.boolean(),
      maxCallDepth: z.number().int().positive(),
      linearization: z.enum(["mixins-first", "superclass-first"]),
      sequenceEquality: z.enum(["structural", "by-kind"]),
      stringIdentity: z.enum(["value", "reference"]),
      stringPlus: z.enum(["concat", "error"]),
      /** Numeric types by factory call (`"bounded(32)"`, `"bounded(16, unsigned)"`, `"unbounded()"`, `"real(single)"`, `"decimal(2)"`). */
      numbers: z.object({
        types: z.record(z.string(), z.string()),
        literals: z.object({ integer: z.string(), real: z.string() }),
        promotion: z.array(z.string()).optional(),
        /** A real with no fractional part displays as `3.0`. */
        showRealPoint: z.boolean().optional(),
      }),
      /** `values.truthy`: `"c"` reads a number as true unless it is zero, and nil as false. */
      truthy: z.enum(["c"]),
      /** `values.cast` as the core's `numericCast` with these options. */
      casts: z.object({ saturate: z.boolean().optional(), charType: z.string().optional() }),
      /** The language's `display`: `"python"` writes nil as `None` and booleans as `True` and `False`. */
      display: z.enum(["python"]),
    })
    .partial()
    .optional(),
});

export type ExerciseFixture = z.infer<typeof ExerciseFixtureSchema>;
