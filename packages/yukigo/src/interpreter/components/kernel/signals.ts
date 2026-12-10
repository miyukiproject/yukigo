import { InterpreterError } from "../../errors.js";
import type { YuValue } from "../../primitives/index.js";
import type { ExecutionCommand } from "./commands.js";
import type { YukigoKernel } from "./index.js";

/**
 * A way for a computation to leave the place where it runs other than by
 * producing a value. The kernel unwinds a signal to the innermost barrier
 * that intercepts it (see `BarrierCommand`); each barrier recognizes the
 * signals it handles. Languages can define their own signals (a labeled
 * break, a generator's yield) by implementing this interface.
 */
export interface Signal {
  /** What happens when the signal reaches the bottom with no barrier left. */
  unintercepted(kernel: YukigoKernel): ExecutionCommand;
}

/** An exception, raised by the program or by the interpreter itself. */
export class RaiseSignal implements Signal {
  constructor(public readonly exception: YuValue | InterpreterError) {}

  unintercepted(kernel: YukigoKernel): never {
    throw kernel.buildSemanticError(
      this.exception instanceof InterpreterError
        ? this.exception
        : new InterpreterError("UncaughtException", String(this.exception)),
    );
  }
}

/** Leaves the innermost function application with a value. */
export class ReturnSignal implements Signal {
  constructor(public readonly value: YuValue) {}

  /** A return outside any function ends the computation with its value. */
  unintercepted(kernel: YukigoKernel): ExecutionCommand {
    return kernel.finish(this.value);
  }
}

/** What a `break` or `continue` that reaches no loop raises. */
const outsideLoop = (context: string, statement: string): InterpreterError =>
  new InterpreterError(context, `'${statement}' used outside of a loop`);

/**
 * Leaves the innermost loop or switch, or the one with `label`, which then
 * evaluates to `value`.
 */
export class BreakSignal implements Signal {
  constructor(
    public readonly value: YuValue,
    public readonly label?: string,
  ) {}

  /** The error this signal becomes where it cannot go on: a function boundary or the bottom. */
  outsideLoop(): InterpreterError {
    return outsideLoop("Break", "break");
  }

  unintercepted(kernel: YukigoKernel): never {
    throw kernel.buildSemanticError(this.outsideLoop());
  }
}

/** Goes on with the next iteration of the innermost loop, or the one with `label`. */
export class ContinueSignal implements Signal {
  constructor(public readonly label?: string) {}

  outsideLoop(): InterpreterError {
    return outsideLoop("Continue", "continue");
  }

  unintercepted(kernel: YukigoKernel): never {
    throw kernel.buildSemanticError(this.outsideLoop());
  }
}

