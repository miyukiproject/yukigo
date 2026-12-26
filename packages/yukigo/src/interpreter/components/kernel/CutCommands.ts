import type { YukigoKernel } from "./index.js";
import type { ExecutionCommand } from "./commands.js";

/**
 * Where a cut cuts back to: the choice points a kernel had when a predicate
 * was called (or a query or test began).
 */
export interface CutBarrier {
  readonly kernel: YukigoKernel;
  readonly depth: number;
}

/** Records a cut barrier where it runs, and goes on with it. */
export class CutBarrierCommand implements ExecutionCommand {
  readonly name = "CUT_BARRIER";

  constructor(public readonly next: (barrier: CutBarrier) => ExecutionCommand) {}

  execute(kernel: YukigoKernel): ExecutionCommand {
    return this.next({ kernel, depth: kernel.choiceDepth });
  }

  createTraceEntry(): void {
    // Not traced: it only reads the kernel.
  }
}

/**
 * A cut: drops the choice points above its barrier and goes on. A cut that
 * runs in a kernel other than its barrier's (inside `\+`, `findall` or the
 * condition of an if-then-else, which each run in their own kernel) is local
 * to that kernel, so it drops all of that kernel's choice points.
 */
export class CutCommand implements ExecutionCommand {
  readonly name = "CUT";

  constructor(
    public readonly barrier: CutBarrier | undefined,
    public readonly next: () => ExecutionCommand,
  ) {}

  execute(kernel: YukigoKernel): ExecutionCommand {
    kernel.cutChoices(this.barrier?.kernel === kernel ? this.barrier.depth : 0);
    return this.next();
  }

  createTraceEntry(): void {
    // Not traced: the commands after it are.
  }
}
