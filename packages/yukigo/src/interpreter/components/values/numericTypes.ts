/**
 * A language's numeric types: one domain per declared
 * name, the types of literals, and how two types promote to a common one.
 */
import { type NumericDomain, type NumericDomainSpec, type Raw, real } from "./domains.js";

/** `values.numbers`: the language's numeric types. */
export interface NumbersConfig {
  /** Each name's domain, made with the core's factories. */
  types: Record<string, NumericDomainSpec>;
  /** The types of integer and real literals that do not name one. */
  literals: { integer: string; real: string };
  /** Widest first: two operands of different types become the earlier one. Unset: the wider by kind. */
  promotion?: string[];
  /** `/` on two integers that divide exactly answers an integer (Prolog's `4 / 2` is `2`). */
  exactDivision?: boolean;
  /** `Round`, `Floor` and `Ceil` of a real answer the integer literal type (Prolog's `round/1`, Haskell's `round`). */
  roundToInteger?: boolean;
  /** A real with no fractional part displays as `3.0` (Java, Haskell, Prolog). Unset: as `3`. */
  showRealPoint?: boolean;
}

/** Without `values.numbers`: one real type, `Number`, as before domains. */
const DEFAULT_CONFIG: NumbersConfig = { types: { Number: real() }, literals: { integer: "Number", real: "Number" } };

const isIntegral = (raw: Raw): boolean => typeof raw === "bigint" || Number.isInteger(raw);

export class NumericTypes {
  private readonly domains = new Map<string, NumericDomain>();
  public readonly integer: NumericDomain;
  public readonly real: NumericDomain;

  constructor(private readonly config: NumbersConfig = DEFAULT_CONFIG) {
    for (const [name, spec] of Object.entries(config.types)) {
      this.domains.set(name, spec(name, this));
    }
    this.integer = this.get(config.literals.integer);
    this.real = this.get(config.literals.real);
  }

  /** Whether `/` on two integers that divide exactly answers an integer. */
  get exactDivision(): boolean {
    return this.config.exactDivision ?? false;
  }

  /** Whether a real with no fractional part displays as `3.0`. */
  get showRealPoint(): boolean {
    return this.config.showRealPoint ?? false;
  }

  /** Whether rounding a real answers an integer. */
  get roundToInteger(): boolean {
    return this.config.roundToInteger ?? false;
  }

  private get promotion(): readonly string[] {
    return this.config.promotion ?? [];
  }

  /** The domain of a declared type, if the language declares it. */
  public find(name: string): NumericDomain | undefined {
    return this.domains.get(name);
  }

  /** The domain of a declared type. */
  public get(name: string): NumericDomain {
    const domain = this.domains.get(name);
    if (domain === undefined) {
      throw new Error(`Unknown numeric type ${name}`);
    }
    return domain;
  }

  /** The literal type for a raw value: the integer one for an integral value, else the real one. */
  public literal(raw: Raw): NumericDomain {
    return isIntegral(raw) ? this.integer : this.real;
  }

  /** The type two operands promote to: the earlier in `promotion`, else the wider. */
  public common(a: NumericDomain, b: NumericDomain): NumericDomain {
    if (a === b) {
      return a;
    }
    const [i, j] = [this.promotion.indexOf(a.name), this.promotion.indexOf(b.name)];
    const ordered = i >= 0 && j >= 0;
    return (ordered ? i <= j : a.rank >= b.rank) ? a : b;
  }

  /**
   * The domain a number is read in next to another one. A number made without
   * a context (a size, a native that did not ask its context) has the default
   * types, and reads as a literal of the other side's language.
   */
  public static resolve(domain: NumericDomain, raw: Raw, peer: NumericDomain): NumericDomain {
    return domain.types === DEFAULT_TYPES && peer.types !== DEFAULT_TYPES ? peer.types.literal(raw) : domain;
  }
}

/** The types of numbers made without a context, and of every number when the language declares none. */
export const DEFAULT_TYPES = new NumericTypes();

/** One registry per numbers configuration, so the domains of an interpreter keep their identity across contexts. */
const registries = new WeakMap<NumbersConfig, NumericTypes>();

/** The numeric types of a configuration: the default ones without `values.numbers`. */
export const numericTypes = (config: NumbersConfig | undefined): NumericTypes => {
  if (config === undefined) {
    return DEFAULT_TYPES;
  }
  const types = registries.get(config) ?? new NumericTypes(config);
  registries.set(config, types);
  return types;
};
