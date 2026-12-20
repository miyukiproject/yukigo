/**
 * Reader for the toy language: turns source text into s-expressions.
 * It knows nothing about yukigo; the forms in `forms/` give them meaning.
 */

export interface Position {
  line: number;
  column: number;
}

export type SExpr =
  | { kind: "number"; value: number; text: string; at: Position }
  | { kind: "string"; value: string; at: Position }
  | { kind: "symbol"; name: string; at: Position }
  | { kind: "list"; items: SExpr[]; at: Position };

export class ToySyntaxError extends Error {
  constructor(message: string, at: Position) {
    super(`${message} (line ${at.line}, column ${at.column})`);
    this.name = "ToySyntaxError";
  }
}

const NUMBER = /^-?\d+(\.\d+)?$/;
const BLANK = /\s/;
const DELIMITERS = new Set(["(", ")", '"', ";"]);
const ESCAPES: Partial<Record<string, string>> = {
  n: "\n",
  t: "\t",
  '"': '"',
  "\\": "\\",
};

class Reader {
  private index = 0;
  private line = 1;
  private column = 1;

  constructor(private readonly source: string) {}

  public readAll(): SExpr[] {
    const exprs: SExpr[] = [];
    this.skipBlank();
    while (!this.atEnd()) {
      exprs.push(this.readExpr());
      this.skipBlank();
    }
    return exprs;
  }

  private readExpr(): SExpr {
    this.skipBlank();
    const at = this.position();
    if (this.atEnd()) {
      throw new ToySyntaxError("Unexpected end of input", at);
    }
    const char = this.peek();
    if (char === ")") {
      throw new ToySyntaxError("Unexpected ')'", at);
    }
    if (char === '"') {
      return this.readString(at);
    }
    return char === "(" ? this.readList(at) : this.readAtom(at);
  }

  private readList(at: Position): SExpr {
    this.advance();
    const items: SExpr[] = [];
    for (;;) {
      this.skipBlank();
      if (this.atEnd()) {
        throw new ToySyntaxError("Unclosed '('", at);
      }
      if (this.peek() === ")") {
        this.advance();
        return { kind: "list", items, at };
      }
      items.push(this.readExpr());
    }
  }

  private readString(at: Position): SExpr {
    this.advance();
    let value = "";
    while (!this.atEnd() && this.peek() !== '"') {
      value += this.readStringChar(at);
    }
    if (this.atEnd()) {
      throw new ToySyntaxError("Unterminated string", at);
    }
    this.advance();
    return { kind: "string", value, at };
  }

  private readStringChar(at: Position): string {
    const char = this.advance();
    if (char !== "\\") {
      return char;
    }
    const escaped = this.advance();
    const value = ESCAPES[escaped];
    if (value === undefined) {
      throw new ToySyntaxError(`Unknown escape '\\${escaped}'`, at);
    }
    return value;
  }

  private readAtom(at: Position): SExpr {
    let text = "";
    while (this.isAtomChar()) {
      text += this.advance();
    }
    return NUMBER.test(text)
      ? { kind: "number", value: Number(text), text, at }
      : { kind: "symbol", name: text, at };
  }

  private isAtomChar(): boolean {
    return (
      !this.atEnd() &&
      !BLANK.test(this.peek()) &&
      !DELIMITERS.has(this.peek())
    );
  }

  private skipBlank(): void {
    while (!this.atEnd()) {
      if (this.peek() === ";") {
        this.skipComment();
      } else if (BLANK.test(this.peek())) {
        this.advance();
      } else {
        return;
      }
    }
  }

  private skipComment(): void {
    while (!this.atEnd() && this.peek() !== "\n") {
      this.advance();
    }
  }

  private atEnd(): boolean {
    return this.index >= this.source.length;
  }

  private peek(): string {
    return this.source.charAt(this.index);
  }

  private position(): Position {
    return { line: this.line, column: this.column };
  }

  private advance(): string {
    const char = this.peek();
    this.index++;
    if (char === "\n") {
      this.line++;
      this.column = 1;
    } else {
      this.column++;
    }
    return char;
  }
}

/** Reads every top-level s-expression in `source`. */
export function read(source: string): SExpr[] {
  return new Reader(source).readAll();
}
