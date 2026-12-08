import { YukigoKernel } from "./index.js";
import type { ExecutionCommand } from "./commands.js";
import { InterpreterVisitor } from "../evaluators/index.js";
import {
  isLogicResult,
  type Substitution,
  type YuValue,
} from "../../primitives/index.js";

/**
 * Logic if-then-else: solves the condition on its own for its first solution
 * only, then continues in the current search with the branch it picks.
 */
export class IfThenElseCommand implements ExecutionCommand {
  readonly name = "IF_THEN_ELSE";

  constructor(
    public readonly conditionCmd: ExecutionCommand,
    public readonly onThen: (solution: Substitution) => ExecutionCommand,
    public readonly onElse: () => ExecutionCommand,
  ) {}

  execute(kernel: YukigoKernel): ExecutionCommand {
    const isolatedContext = kernel.evaluator.getContext().clone();
    const isolatedKernel = new YukigoKernel(
      new InterpreterVisitor(isolatedContext),
      "first",
    );
    const result = isolatedKernel.run(this.conditionCmd) as YuValue | undefined;
    if (result !== undefined && isLogicResult(result) && result.allSuccessful()) {
      const [solution] = result.getSuccessfulSolutions();
      return this.onThen(solution);
    }
    return this.onElse();
  }

  createTraceEntry(): void {
    // Not traced: the branches' own commands are.
  }
}
