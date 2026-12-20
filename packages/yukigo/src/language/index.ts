/**
 * The contract a language package fulfils, and how the core assembles a run from it
 */
import type { AST, Expression, SourceLocation } from "yukigo-ast";
import type { RuntimeContext } from "../interpreter/components/RuntimeContext.js";
import type { YukigoHook } from "../interpreter/components/hooks/YukigoHook.js";
import type { InterpreterError } from "../interpreter/errors.js";
import type { YuValue } from "../interpreter/primitives/index.js";
import type { NativeExtension } from "../interpreter/utils.js";
import type { MethodResolver } from "../interpreter/components/dispatch/MethodResolver.js";
import type {
  Display,
  InterpreterConfig,
  LogicSearchMode,
  LogicSemantics,
  RedefinableOperator,
} from "../utils/helpers.js";

/** The contract versions this core accepts. */
export const SUPPORTED_CONTRACT = 1;

/** A problem a language's static checks found in a program. */
export interface Diagnostic {
  message: string;
  loc?: SourceLocation;
}

/** Traits of a language */
export interface LanguageSemantics {
  evaluation: "strict" | "lazy";
  mutability: boolean;
  /** Operators an object can redefine, mapped to the selector of its method. */
  operatorSelectors?: Partial<Record<RedefinableOperator, string>>;
  /** Decimal digits numbers keep. Unset keeps full double precision. */
  numericPrecision?: number;
  /**
   * Resolvers asked, in order, for messages sent to values that are not
   * objects, and for those an object does not understand by itself. Default:
   * `defaultMethodResolvers()`, the natives keyed `"<kind>.<selector>"` and nil answering nil.
   */
  methodResolvers?: MethodResolver[];
  /**
   * The language's unit value: what a function or method body that ends
   * without `return` answers (Python `None`, Wollok `void`). Default: nil.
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
  /**
   * How a value is written as text, as `Print` writes it (Python `None`,
   * Haskell `True`). Default: the value's own `toString`.
   */
  display?: Display;
  /** How the language's logic programs behave. Default: see `LogicSemantics`. */
  logic?: LogicSemantics;
  /**
   * How many function and method applications can be running at once. A call
   * past it raises a `StackOverflow` error the program can catch (Java's
   * `StackOverflowError`). Default: no limit.
   */
  maxCallDepth?: number;
  /**
   * Where a class's mixins go in method lookup: before its superclass
   * (`"mixins-first"`, the default, as in Wollok), or after its whole
   * superclass chain (`"superclass-first"`: Java, where a class's method wins
   * over an interface's default method).
   */
  linearization?: InterpreterConfig["linearization"];
  /** How the language's values behave where languages differ (docs/design/values.md). */
  values?: InterpreterConfig["values"];
}

/** Everything the core needs to run programs of one language. */
export interface LanguageDefinition {
  /** Contract version the definition was written for. */
  contract: number;
  /** Stable identifier for messages and reports. */
  name: string;
  syntax: {
    /** The user's code only, does not include parsed prelude. */
    parse(code: string): AST;
    /** An expression or a query. */
    parseExpression(code: string): Expression;
    /** Static checks of a whole program, prelude included. */
    check?(program: AST): Diagnostic[];
  };
  prelude: {
    /** The language's library, already parsed. */
    readonly ast: AST;
    /** The natives the prelude and the language's values need. */
    readonly natives: ReadonlyMap<string, NativeExtension>;
    /**
     * The modules an `Import` can name, each with the prelude declarations
     * it exports. The prelude stays reachable without importing them.
     */
    readonly modules?: ReadonlyMap<string, readonly string[]>;
  };
  semantics: LanguageSemantics;
  /** How an error of the core becomes a value of the language. */
  errors?: {
    toLanguageValue(
      error: InterpreterError,
      ctx: RuntimeContext,
    ): YuValue | Error | undefined;
  };
}

export interface RunOptions {
  debug: boolean;
  /** How many solutions a query returns. */
  outputMode: LogicSearchMode;
  /** Tracing and tooling. Language behaviour belongs in the definition. */
  hooks: YukigoHook[];
}

export class UnsupportedLanguage extends Error {
  constructor(name: string, contract: number) {
    super(
      `Language '${name}' was written for contract ${contract}, but this version of yukigo supports contract ${SUPPORTED_CONTRACT}.`,
    );
    this.name = "UnsupportedLanguage";
  }
}

/** Tells a definition from a plain AST, for the constructors that take either. */
export const isLanguageDefinition = (
  value: LanguageDefinition | AST,
): value is LanguageDefinition => !Array.isArray(value);

const errorHook = (language: LanguageDefinition): YukigoHook[] => {
  const errors = language.errors;
  if (errors === undefined) {
    return [];
  }
  return [
    {
      onInterpreterError: (error, ctx) => errors.toLanguageValue(error, ctx),
    },
  ];
};

const semanticsConfig = (
  semantics: LanguageSemantics,
): Partial<InterpreterConfig> => ({
  lazyLoading: semantics.evaluation === "lazy",
  mutability: semantics.mutability,
  operatorSelectors: semantics.operatorSelectors,
  numericPrecision: semantics.numericPrecision,
  methodResolvers: semantics.methodResolvers,
  unit: semantics.unit,
  openObjects: semantics.openObjects,
  implicitSelf: semantics.implicitSelf,
  display: semantics.display,
  logic: semantics.logic,
  maxCallDepth: semantics.maxCallDepth,
  linearization: semantics.linearization,
  values: semantics.values,
});

const runConfig = (
  language: LanguageDefinition,
  options: Partial<RunOptions>,
): Partial<InterpreterConfig> => ({
  debug: options.debug ?? false,
  outputMode: options.outputMode ?? "first",
  hooks: [...errorHook(language), ...(options.hooks ?? [])],
});

/** The program and configuration the core runs for `program` in `language`. */
export function assemble(
  language: LanguageDefinition,
  program: AST,
  options: Partial<RunOptions> = {},
): { ast: AST; config: Partial<InterpreterConfig> } {
  if (language.contract !== SUPPORTED_CONTRACT) {
    throw new UnsupportedLanguage(language.name, language.contract);
  }
  return {
    ast: [...language.prelude.ast, ...program],
    config: {
      nativeProviders: new Map(language.prelude.natives),
      modules: language.prelude.modules,
      ...semanticsConfig(language.semantics),
      ...runConfig(language, options),
    },
  };
}
