import { Fact, type Rule, type Visitor } from "yukigo-ast";
import { InterpreterError } from "../../errors.js";
import { YuValue } from "../YuValue.js";
import type { ExecutionCommand } from "../../components/kernel/commands.js";
import { boolean, error, raise } from "../../utils.js";

type Clause = Fact | Rule;

/**
 * The predicates of one name. A predicate is its name and its arity, so
 * `f/2` and `f/3` are two predicates; the environment looks values up by
 * name, so one value holds the clauses of each arity, in written order.
 */
export class RuntimePredicate extends YuValue {
  public readonly kind = "RuntimePredicate";
  private readonly clausesByArity = new Map<number, Clause[]>();
  constructor(
    public identifier: string,
    clauses: Clause[],
  ) {
    super();
    if (clauses.length === 0) {
      throw new InterpreterError(
        "RuntimePredicate",
        `Predicate "${identifier}" must have at least one clause.`,
      );
    }
    clauses.forEach((clause) => this.addClause(clause));
  }

  /** Every clause, arity by arity, each arity's in written order. */
  public get equations(): Clause[] {
    return [...this.clausesByArity.values()].flat();
  }

  /** The arities the name has a predicate for. */
  public get arities(): number[] {
    return [...this.clausesByArity.keys()];
  }

  public equals(other: YuValue): ExecutionCommand {
    return boolean(other === this);
  }
  public compare(_other: YuValue): ExecutionCommand {
    return raise(
      error("RuntimePredicate.compare", "Predicates are not comparable"),
    );
  }

  /** Visits the clauses of the predicate of `arity`, in order. */
  public apply<T>(visitor: Visitor<T>, arity: number): T[] {
    return (this.clausesByArity.get(arity) ?? []).map((clause) => clause.accept(visitor));
  }
  public addClause(clause: Clause): void {
    const arity = arityOf(clause);
    this.clausesByArity.set(arity, [...(this.clausesByArity.get(arity) ?? []), clause]);
  }
  /** Whether the name has a predicate of `arity`. */
  public hasArity(arity: number): boolean {
    return this.clausesByArity.has(arity);
  }

  public toJSON(): unknown {
    return {
      identifier: this.identifier,
      arities: this.arities,
    };
  }

  public toString(): string {
    return `[Predicate: ${this.arities.map((arity) => `${this.identifier}/${arity}`).join(", ")}]`;
  }
}

const arityOf = (clause: Clause): number => {
  if (clause.is(Fact)) {
    return clause.patterns.length;
  }
  return clause.equations.length > 0 ? clause.equations[0].patterns.length : 0;
};

export const isRuntimePredicate = (prim: unknown): prim is RuntimePredicate => {
  return prim instanceof RuntimePredicate;
};
