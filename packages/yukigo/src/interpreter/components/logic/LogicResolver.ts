import type { Fact, Rule, UnguardedBody, Visitor, ASTNode, Pattern, Guard } from "yukigo-ast";
import { NativeBody } from "yukigo-ast";
import { type LogicExecutable, type Scope, scopeWithBarrier } from "./LogicEngine.js";
import { type CutBarrier, CutBarrierCommand } from "../kernel/CutCommands.js";
import type { RuntimeContext } from "../RuntimeContext.js";
import { InterpreterError } from "../../errors.js";
import {
  StepCommand,
  BindCommand,
  FailCommand,
  ChoiceCommand,
  BacktrackCommand,
  type ExecutionCommand,
} from "../kernel/commands.js";
import type { LogicTranslator } from "./LogicTranslator.js";
import type { VariableTerm } from "./LogicTerm.js";
import {
  isLogicResult,
  LogicResult,
  LogicAnswer,
  isRuntimePredicate,
  YuBoolean,
  type LogicTerm,
  type Substitution,
} from "../../primitives/index.js";
import { error, raise } from "../../utils.js";
import { solveNative } from "./nativePredicates.js";

/**
 * Unified parameter list unification.
 */
function unifyParameters(
  patterns: Pattern[],
  args: LogicTerm[],
  baseSubst: Substitution,
  translator: LogicTranslator,
  scope: Map<string, VariableTerm>,
  onSuccess: (subst: Substitution) => ExecutionCommand,
  onFailure: () => ExecutionCommand,
): ExecutionCommand {
  const next = (
    index: number,
    currentSubst: Substitution,
  ): ExecutionCommand => {
    if (index >= patterns.length) {
      return onSuccess(currentSubst);
    }
    const term = translator.patternToTerm(patterns[index], scope);
    return new BindCommand(term.unify(args[index], currentSubst), (res) => {
      if (res instanceof YuBoolean && res.value) {
        return next(index + 1, currentSubst);
      }
      return onFailure();
    });
  };
  return next(0, new Map(baseSubst));
}

class KernelBodyVisitor implements Visitor<ExecutionCommand> {
  constructor(
    private readonly solveBody: Solver,
    private readonly substs: Substitution,
    private readonly scope: Scope,
  ) {}

  public visitUnguardedBody(body: UnguardedBody): ExecutionCommand {
    return this.solveBody(body.sequence.statements, this.substs, this.scope);
  }

  public visitGuard(guard: Guard): ExecutionCommand {
    return new BindCommand(
      this.solveBody([guard.condition], this.substs, this.scope),
      (res) => {
        if (!isLogicResult(res) || !res.allSuccessful()) {
          return new BacktrackCommand();
        }

        const solutions = res.getSuccessfulSolutions();
        if (solutions.length === 1) {
          return this.solveBody([guard.body], solutions[0], this.scope);
        }

        return new ChoiceCommand(
          solutions.map((s) => this.solveBody([guard.body], s, this.scope)),
        );
      },
    );
  }

  public fallback(node: ASTNode): ExecutionCommand {
    return new FailCommand(
      new InterpreterError(
        "Logic",
        `Unexpected node ${node.constructor.name} in equation body`,
      ),
    );
  }
}

type Solver = (
  expressions: LogicExecutable[],
  env: Substitution,
  scope?: Scope,
) => ExecutionCommand;

/** A call of a predicate: what its clauses are tried with. */
export interface GoalCall {
  readonly args: LogicTerm[];
  readonly baseSubst: Substitution;
  readonly solveBody: Solver;
  readonly translator: LogicTranslator;
  readonly cutBarrier: CutBarrier;
  readonly ctx: RuntimeContext;
}

export class GoalKernelVisitor implements Visitor<ExecutionCommand> {
  private readonly args: LogicTerm[];
  private readonly baseSubst: Substitution;
  private readonly solveBody: Solver;
  private readonly translator: LogicTranslator;
  private readonly cutBarrier: CutBarrier;

  constructor(private readonly call: GoalCall) {
    ({
      args: this.args,
      baseSubst: this.baseSubst,
      solveBody: this.solveBody,
      translator: this.translator,
      cutBarrier: this.cutBarrier,
    } = call);
  }

  public visitFact(fact: Fact): ExecutionCommand {
    const scope = new Map<string, VariableTerm>();
    const onSuccess = (substs: Substitution): StepCommand =>
      new StepCommand(new LogicResult([new LogicAnswer(true, substs)]));

    return unifyParameters(
      fact.patterns,
      this.args,
      this.baseSubst,
      this.translator,
      scope,
      onSuccess,
      () => new BacktrackCommand(),
    );
  }

  public visitRule(rule: Rule): ExecutionCommand {
    const tryEquation = (eqIndex: number): ExecutionCommand => {
      if (eqIndex >= rule.equations.length) {
        return new BacktrackCommand();
      }

      const eq = rule.equations[eqIndex];
      if (eq.body instanceof NativeBody) {
        return new ChoiceCommand([
          solveNative(this.call, rule.identifier.value, eq.body),
          tryEquation(eqIndex + 1),
        ]);
      }
      const scope = scopeWithBarrier(this.cutBarrier);

      const onFailure = (): ExecutionCommand => tryEquation(eqIndex + 1);
      const onSuccess = (substs: Substitution): ExecutionCommand => {
        const bodyVisitor = new KernelBodyVisitor(
          this.solveBody,
          substs,
          scope,
        );
        const currentCmd = eq.body.accept(bodyVisitor);
        return new ChoiceCommand([currentCmd, tryEquation(eqIndex + 1)]);
      };

      return unifyParameters(
        eq.patterns,
        this.args,
        this.baseSubst,
        this.translator,
        scope,
        onSuccess,
        onFailure,
      );
    };

    return tryEquation(0);
  }

  public fallback(node: ASTNode): ExecutionCommand {
    return new FailCommand(
      new InterpreterError(
        "Logic",
        `Unexpected node ${node.constructor.name} in predicate definition`,
      ),
    );
  }
}

/**
 * Solves a single logic goal (predicate call) using the Kernel.
 * Returns a non-deterministic command. Aggregation should happen at top-level.
 */
export function solveGoalKernel(
  ctx: RuntimeContext,
  predicateName: string,
  args: LogicTerm[],
  solveBody: Solver,
  baseSubst: Substitution,
  translator: LogicTranslator,
): ExecutionCommand {
  const pred = ctx.isDefined(predicateName) ? ctx.lookup(predicateName) : null;

  if (!isRuntimePredicate(pred) || !pred.hasArity(args.length)) {
    return ctx.config.logic?.unknownPredicate === "error"
      ? raise(error("Logic", `Unknown procedure: ${predicateName}/${args.length}`))
      : new BacktrackCommand();
  }

  // A cut in one of the clauses cuts back to here, before their alternatives.
  return new CutBarrierCommand((cutBarrier) => {
    const visitor = new GoalKernelVisitor({ args, baseSubst, solveBody, translator, cutBarrier, ctx });
    const choices = pred
      .apply(visitor, args.length)
      .filter((c) => !(c instanceof FailCommand));

    if (choices.length === 0) {
      return new BacktrackCommand();
    }
    return choices.length === 1 ? choices[0] : new ChoiceCommand(choices);
  });
}
