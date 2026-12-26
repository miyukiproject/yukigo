import {
  Continuation,
  ExecutionCommand,
  SignalHandler,
  StepCommand,
} from "./commands.js";
import { RaiseSignal, type Signal } from "./signals.js";
import { boolean, EnvStack } from "../../utils.js";
import { ErrorFrame, InterpreterError } from "../../errors.js";
import { YuNil, YuValue } from "../../primitives/index.js";
import { Evaluator } from "../evaluators/BaseEvaluator.js";

export type LogicSearchMode = "first" | "all" | "stream";

/** A point the kernel can unwind to; see `BarrierCommand`. */
export interface Barrier {
  readonly handler: SignalHandler;
  readonly continuationDepth: number;
  /** How many barriers of function applications there are up to this one, itself included. */
  readonly callDepth: number;
}

export interface ChoicePoint {
  alternatives: ExecutionCommand[];
  continuationStack: Continuation[];
  envSnapshot: EnvStack;
}

export class YukigoKernel {
  public readonly kid = Math.floor(Math.random() * 9999);
  private logicalTrace: ExecutionCommand[] = [];
  private continuationStack: Continuation[] = [];
  private choiceStack: ChoicePoint[] = [];
  private finalResult: YuValue | undefined;
  private searchExhausted = false;

  private barrierStack: Barrier[] = [];

  constructor(
    public readonly evaluator: Evaluator,
    private readonly mode: LogicSearchMode = "first",
  ) {}

  /**
   * Pushes a continuation to the logical stack.
   */
  public pushContinuation(cont: Continuation): void {
    this.continuationStack.push(cont);
  }

  /**
   * Pops a continuation from the stack and executes it with the provided value.
   * If the stack is empty, sets the final result.
   */
  public popAndExecute(value: YuValue): ExecutionCommand | void {
    const next = this.continuationStack.pop();
    if (!next) {
      this.finalResult = value;
      return;
    }
    return next(value);
  }

  public pushBarrier(handler: SignalHandler, isCall = false): Barrier {
    const callDepth = this.callDepth + (isCall ? 1 : 0);
    if (isCall) {
      this.checkCallDepth(callDepth);
    }
    // The depth tells where to cut the continuation stack when a signal
    // raised inside the barrier reaches it.
    const barrier = { handler, continuationDepth: this.continuationStack.length, callDepth };
    this.barrierStack.push(barrier);
    return barrier;
  }

  /** Throws a StackOverflow once `callDepth` passes the language's limit, if it sets one. */
  private checkCallDepth(callDepth: number): void {
    const limit = this.evaluator.getContext().config.maxCallDepth;
    if (limit !== undefined && callDepth > limit) {
      throw new InterpreterError("StackOverflow", `Call depth exceeded ${limit}`);
    }
  }

  /** How many function applications are running: the call depth of the innermost barrier. */
  public get callDepth(): number {
    return this.barrierStack.at(-1)?.callDepth ?? 0;
  }

  /**
   * Removes a barrier its computation left normally, together with any
   * barrier above it that was left behind (e.g. by backtracking).
   */
  public removeBarrier(barrier: Barrier): void {
    const index = this.barrierStack.lastIndexOf(barrier);
    if (index >= 0) {
      this.barrierStack.length = index;
    }
  }

  /**
   * Unwinds to the innermost barrier that intercepts the signal, cutting the
   * continuation stack back to each barrier it reaches.
   */
  public handleSignal(signal: Signal): ExecutionCommand {
    // intentional infinite loop cuts with return
    for (;;) {
      const barrier = this.barrierStack.pop();
      if (barrier === undefined) {
        return signal.unintercepted(this);
      }
      this.continuationStack.length = barrier.continuationDepth;
      const next = barrier.handler(signal);
      if (next !== undefined) {
        return next;
      }
    }
  }

  /** Ends the computation with `value`, discarding pending continuations. */
  public finish(value: YuValue): ExecutionCommand {
    this.continuationStack = [];
    return new StepCommand(value);
  }

  /** How many choice points are pending: where a cut barrier is. */
  public get choiceDepth(): number {
    return this.choiceStack.length;
  }

  /** Drops every choice point above `depth`: what a cut does. */
  public cutChoices(depth: number): void {
    this.choiceStack.length = Math.min(this.choiceStack.length, depth);
  }

  /**
   * Handles a choice point by trying the first alternative and saving the others.
   */
  public handleChoice(
    alternatives: ExecutionCommand[],
  ): ExecutionCommand | void {
    if (alternatives.length === 0) return this.handleBacktrack();

    const [first, ...rest] = alternatives;

    if (rest.length > 0) {
      this.choiceStack.push({
        alternatives: rest,
        continuationStack: [...this.continuationStack],
        envSnapshot: this.evaluator.getContext().cloneEnv(),
      });
    }

    return first;
  }

  /**
   * Attempts to backtrack to the last saved choice point.
   */
  public handleBacktrack(): ExecutionCommand {
    const lastChoice = this.choiceStack.pop();

    if (!lastChoice) {
      // logic tree is empty sooo
      this.searchExhausted = true;
      this.continuationStack = [];
      return boolean(false);
    }

    this.searchExhausted = false;

    // clones the stack and environment
    this.continuationStack = [...lastChoice.continuationStack];
    const clonedEnv = this.evaluator
      .getContext()
      .cloneEnv(lastChoice.envSnapshot);
    this.evaluator.getContext().setEnv(clonedEnv);

    const [next, ...remaining] = lastChoice.alternatives;

    if (remaining.length > 0) {
      this.choiceStack.push({
        ...lastChoice,
        alternatives: remaining,
      });
    }

    return next;
  }
  // TODO: remove this f- any
  public run(initialCommand: ExecutionCommand): any {
    const stream = this.executionStream(initialCommand);

    switch (this.mode) {
      case "stream":
        return stream;
      case "first":
        const result = stream.next();
        return result.done ? undefined : result.value;
      case "all":
        return Array.from(stream);

      default:
        throw new Error(`Output mode "${this.mode}" not supported.`);
    }
  }

  private *executionStream(
    initialCommand: ExecutionCommand,
  ): Generator<YuValue, void, unknown> {
    let current: ExecutionCommand | void = initialCommand;
    this.searchExhausted = false;
    let steps = 0;

    while (current) {
      steps++;
      this.logicalTrace.push(current);
      // cleans the older traces to avoid consuming memory
      if (this.logicalTrace.length > 50) this.logicalTrace.shift();

      current = this.step(current);

      if (!current) {
        if (this.searchExhausted) break;
        yield this.finalResult || YuNil.getInstance();
        current = this.handleBacktrack();
      }
    }
  }

  /**
   * Executes one command. An error the interpreter detects while executing
   * it is raised like any other exception, so the program can catch it.
   * Other errors are bugs of the host and end the run.
   */
  private step(command: ExecutionCommand): ExecutionCommand | void {
    try {
      return command.execute(this);
    } catch (error) {
      if (!(error instanceof InterpreterError)) {
        throw error;
      }
      return this.handleSignal(new RaiseSignal(error));
    }
  }

  public getLogicalTrace() {
    return this.logicalTrace;
  }

  public buildSemanticError(baseError: Error): Error {
    if (baseError.name === "FailedAssert") return baseError;

    const frames = this.getStackFromTrace();

    if (baseError instanceof InterpreterError) {
      if (baseError.frames.length === 0) {
        frames.forEach((f) => baseError.pushFrame(f));
      }
      return baseError;
    }

    const newErr = new InterpreterError("Yukigo VM Error", baseError.message);
    frames.forEach((f) => newErr.pushFrame(f));
    return newErr;
  }

  private getStackFromTrace(): ErrorFrame[] {
    const frames: ErrorFrame[] = [];
    let index = this.logicalTrace.length - 1;
    // loops through logicalTrace and collects traces
    for (index; index >= 0; index--) {
      const cmd = this.logicalTrace[index];
      const trace = cmd.createTraceEntry();
      // not all commands leave traces
      if (!trace) continue;
      frames.push(trace.frame);
      if (frames.length >= 10) break;
    }
    return frames;
  }
}
