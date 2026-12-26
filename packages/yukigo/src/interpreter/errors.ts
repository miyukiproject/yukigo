import { SourceLocation } from "yukigo-ast";
import { YuValue } from "./primitives/YuValue.js";

export interface ErrorFrame {
  nodeType: string;
  loc?: SourceLocation;
}

export class InterpreterError extends Error {
  context: string;
  frames: ErrorFrame[];
  /** The message without the context prefix, as a program sees it. */
  readonly description: string;

  constructor(context: string, message: string, frames: ErrorFrame[] = []) {
    super(`[${context}] ${message}`);
    this.context = context;
    this.description = message;
    this.frames = frames;
    this.name = "InterpreterError";
  }

  pushFrame(frame: ErrorFrame) {
    this.frames.push(frame);
  }

  formatStack(): string {
    if (!this.frames.length) return "";
    const formatted = this.frames
      .map((f) => {
        const loc = f.loc ? ` (line ${f.loc.line}, col ${f.loc.column})` : "";
        return `  • ${f.nodeType}${loc}`;
      })
      .join("\n");
    return `\nTrace:\n${formatted}`;
  }

  override toString(): string {
    return `${this.message}${this.formatStack()}`;
  }
}

export class UnexpectedNode extends InterpreterError {
  constructor(nodeCons: string, context: string) {
    super(context, `${nodeCons} not expected in ${context}.`);
    this.name = "UnexpectedNode";
  }
}
export class UnexpectedValue extends InterpreterError {
  constructor(ctx: string, expected: string, got: string) {
    super(ctx, `Expected ${expected} but got ${got}`);
  }
}

export class UnboundVariable extends InterpreterError {
  constructor(name: string) {
    super("Symbol Lookup", `Unbound variable: ${name}`);
  }
}

export class NotConcatenable extends InterpreterError {
  constructor() {
    super("[Concat]", "Cannot concat non-concatenable types.");
  }
}

/** An integral division (`Quotient`, `Remainder`, `FloorDivide`, `Modulo`) by zero: a language can map it to its own exception. */
export class DivisionByZero extends InterpreterError {
  constructor(op: string) {
    super("[DivisionByZero]", `${op}: divide by zero`);
  }
}

export class UnsupportedOperation extends InterpreterError {
  constructor(val: YuValue, op: string) {
    super("[Unsupported]", `${val.getType()} does not support '${op}'`);
  }
}