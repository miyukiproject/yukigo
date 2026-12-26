import type { RuntimeContext } from "../interpreter/components/RuntimeContext.js";
import type { YuValue } from "../interpreter/primitives/index.js";
import { parseDocument } from "yaml";
import { DefaultSmellsSet, type InspectionRule, type TargetSuffix } from "../analyzer/index.js";
import type { ValueSemantics } from "./values.js";
import type {
  ArithmeticBinaryOperator,
  ComparisonOperatorType,
  ArithmeticUnaryOperator,
} from "yukigo-ast";
import type { NativeExtension } from "../interpreter/utils.js";
import type { MethodResolver } from "../interpreter/components/dispatch/MethodResolver.js";
import type { YukigoHook } from "../interpreter/components/hooks/YukigoHook.js";

const declareMap: Record<string, string> = {
  HasBinding: "Declares",
  HasTypeDeclaration: "DeclaresTypeAlias",
  HasTypeSignature: "DeclaresTypeSignature",
  HasVariable: "DeclaresVariable",
  HasDirectRecursion: "DeclaresRecursively",
};
/**
 * Names Mulang renamed, and second names it has for one inspection, with the
 * name the analyzer knows: it knows each inspection by one name only.
 */
const RENAMED: Record<string, string> = {
  Inherits: "DeclaresSuperclass",
  UsesArithmetic: "UsesMath",
  UsesWrongCaseBindings: "HasWrongCaseIdentifiers",
  HasWrongCaseBinding: "HasWrongCaseIdentifiers",
  HasMisspelledBindings: "HasMisspelledIdentifiers",
  HasTooShortBindings: "HasTooShortIdentifiers",
  ReturnsNull: "ReturnsNil",
};

const currentName = (inspection: string): string => RENAMED[inspection] ?? inspection;

/** A V0 inspection, as Mulang's gem tells them apart: a `Has*` that is not a smell. */
const isV0 = (inspection: string): boolean => inspection.startsWith("Has") && !(inspection in DefaultSmellsSet);

type MulangInspection = {
  inspection: string;
  binding: string;
  args?: string[];
};

type MulangInspectionV2 = {
    args: string[];
    binding: string;
    inspection: string;
    expected: boolean;
}

export type LogicSearchMode = "first" | "all" | "stream";
export type RedefinableOperator =
  | ArithmeticBinaryOperator
  | ComparisonOperatorType;

/**
 * How a language writes a value as text: the text of the values it writes its
 * own way, and undefined for the rest, which the core writes. `show` writes a
 * nested value the same way, the language first.
 */
export type Display = (value: YuValue, show: (value: YuValue) => string) => string | undefined;

/** How a language's logic programs behave. */
export interface LogicSemantics {
  /**
   * The functors arithmetic evaluates, keyed `name/arity` (Prolog's `"+/2"`
   * is `Plus`): a term built from them, as `X = 1+2` builds one, is
   * evaluated where an expression reads it, as `Y is X * 2` does. Unset: no
   * term is evaluated.
   */
  evaluable?: ReadonlyMap<string, ArithmeticBinaryOperator | ArithmeticUnaryOperator>;
  /**
   * Whether unification checks that a variable does not occur in the term it
   * is bound to, so that `X = f(X)` fails. Default: true. ISO Prolog: false,
   * and `X = f(X)` builds a cyclic term.
   */
  occursCheck?: boolean;
  /**
   * What a goal of a predicate that is not defined does: `"fail"` (the
   * default) or `"error"`, an `Unknown procedure` error a program can catch,
   * as in ISO Prolog.
   */
  unknownPredicate?: "fail" | "error";
}

export interface InterpreterConfig {
  nativeProviders: Map<string, NativeExtension>;
  lazyLoading: boolean;
  /** How logic programs behave; see `LogicSemantics`. */
  logic?: LogicSemantics;
  debug: boolean;
  outputMode: LogicSearchMode;
  mutability: boolean;
  hooks?: YukigoHook[];
  /**
   * Binary operators that objects of the language can redefine as methods,
   * mapped to the selector of that method (e.g. `{ LessThan: "<" }`). When
   * the left operand is an object that understands the selector, the
   * operation is sent to it as a message. Unset for languages without
   * user-definable operators.
   */
  operatorSelectors?: Partial<Record<RedefinableOperator, string>>;
  /**
   * Resolvers asked, in order, for messages sent to values that are not
   * objects, and for those an object does not understand by itself. Unset uses
   * `defaultMethodResolvers()`: the natives, and nil answering nil.
   */
  methodResolvers?: MethodResolver[];
  /**
   * The value a body that ends without `return` answers, and a native with no
   * implementation. Unset answers nil.
   */
  unit?(ctx: RuntimeContext): YuValue;
  /**
   * Whether assigning a field an object does not declare creates it (Python,
   * JS). Default: false, it is an error.
   */
  openObjects?: boolean;
  /**
   * Whether a method sees its receiver's fields as bare names (Java, Wollok).
   * Default: true. With false (Python, JS, Ruby) fields are reached only
   * with a `FieldAccess` on `self`.
   */
  implicitSelf?: boolean;
  /** How many applications can run at once; past it, a catchable `StackOverflow` error. Default: no limit. */
  maxCallDepth?: number;
  /**
   * Where a class's mixins go in method lookup: before its superclass
   * (`"mixins-first"`, the default, as in Wollok), or after its whole
   * superclass chain (`"superclass-first"`: Java, where a class's method wins
   * over an interface's default method).
   */
  linearization?: "mixins-first" | "superclass-first";
  /** How values behave where languages differ: see `ValueSemantics`. */
  values?: ValueSemantics;
  /**
   * How a value is written as text, as `Print` writes it (Python `None`,
   * Haskell `True`). Default: the value's own `toString`.
   */
  display?: Display;
  /**
   * The modules an `Import` can name, each with the prelude names it
   * exports (Haskell `Data.Char`). Unset: the language has no modules.
   */
  modules?: ReadonlyMap<string, readonly string[]>;
}

const NEGATION_PREFIXES = new Set(["Not", "Except"]);
const SUFFIX_ARGS = new Set<TargetSuffix>(["like", "except"]);

const isValidFormat = (inspection: unknown): inspection is MulangInspection =>
  inspection !== null &&
  typeof inspection === "object" &&
  "inspection" in inspection &&
  "binding" in inspection;

/**
 * Translates Mulang inspections (YAML format) to an array of `InspectionRule` objects.
 * @param mulangYamlString The Mulang inspection syntax as a YAML string.
 * @returns An array of InspectionRule objects.
 */
export class MulangAdapter {
  public translateMulangInspection(mulangInspection: unknown): InspectionRule {
    if (!isValidFormat(mulangInspection)) {
      throw new Error(
        `Skipping malformed Mulang inspection entry: ${String(mulangInspection)}`,
      );
    }

    // transforms Mulang v0 to v2
    const { inspection, expected, binding, args } =
      this.transformToV2(mulangInspection);

    const { resolvedArgs, targetSuffix, matcher } =
      this.retrieveArguments(args);

    return {
      inspection,
      expected,
      binding,
      args: resolvedArgs,
      // these should not exist in the InspectionRule if they are undefined
      ...(targetSuffix !== undefined && { targetSuffix }),
      ...(matcher !== undefined && { matcher }),
    };
  }

  public translateMulangExpectations(mulangYamlString: string): InspectionRule[] {
    if (mulangYamlString === "") {
      return [];
    }
    const parsedYaml = parseDocument(mulangYamlString).toJS();

    if (!parsedYaml) {
      return []
    };

    const expectations = this.extractExpectations(parsedYaml)

    const inspectionRules: InspectionRule[] = [];

    for (const mulangInspection of expectations) {
      const inspection = this.translateMulangInspection(mulangInspection);
      inspectionRules.push(inspection);
    }

    return inspectionRules;
  }

  private extractExpectations(yaml: unknown): unknown[] {
    if (Array.isArray(yaml)) {
      return yaml;
    } 
    if (yaml !== null && typeof yaml === "object" && "expectations" in yaml && Array.isArray(yaml.expectations)) {
      return yaml.expectations;
    }
    throw new Error(
      "Invalid Mulang YAML structure. Expected 'expectations' to be an array.",
    );
  }

  private transformToV2(mulangInspection: MulangInspection): MulangInspectionV2 {
    const parts = mulangInspection.inspection.split(":");
    const {
      expected,
      inspection,
      args: parsedArgs,
    } = this.parseNegation(parts);
    const args = mulangInspection.args ?? parsedArgs;
    const v2 = this.applyV0ToV2(inspection, args, mulangInspection.binding);
    return { expected, ...v2 };
  }
  private parseNegation(parts: string[]) {
    const negated = NEGATION_PREFIXES.has(parts[0]);
    return {
      expected: !negated,
      inspection: parts[negated ? 1 : 0],
      args: parts.slice(negated ? 2 : 1),
    };
  }
  private applyV0ToV2(written: string, args: string[], binding: string) {
    const inspection = currentName(written);
    if (inspection in declareMap) {
      return {
        inspection: declareMap[inspection],
        ...promoteBindingToTarget(args, binding),
      };
    }

    if (inspection === "HasArity") {
      return {
        inspection: "DeclaresComputationWithArity",
        args: [args[0], ...(binding !== "" && binding !== "*" ? [binding] : [])],
        binding: "*",
      };
    }

    if (inspection === "HasUsage") {
      return { inspection: "Uses", args, binding };
    }

    // Any other V0 inspection is used, not declared: Mulang's gem turns `Has` into `Uses`.
    if (isV0(inspection)) {
      return { inspection: currentName(inspection.replace(/^Has/, "Uses")), args, binding };
    }

    return { inspection, args, binding };
  }

  private retrieveArguments(args: string[]) {
    const targetSuffix = args.find((a): a is TargetSuffix =>
      SUFFIX_ARGS.has(a as TargetSuffix),
    );

    const matcherIndex = args.findIndex((a) => a.startsWith("With"));
    const matcher =
      matcherIndex !== -1
        ? {
            type: `with_${args[matcherIndex].slice(4).toLowerCase()}`,
            value: args[matcherIndex + 1],
          }
        : undefined;

    const consumed = new Set([
      ...(targetSuffix !== undefined ? [targetSuffix] : []),
      ...(matcherIndex !== -1
        ? [args[matcherIndex], args[matcherIndex + 1]]
        : []),
    ]);

    const resolvedArgs = args.filter((a) => !consumed.has(a));

    return {
      targetSuffix:
        targetSuffix ??
        (resolvedArgs.length > 0 ? "named" : undefined),
      matcher,
      resolvedArgs,
    };
  }
}

const promoteBindingToTarget = (args: string[], binding: string) => ({
  args: binding !== "" && binding !== "*" ? [binding, ...args] : args,
  binding: "*",
});
