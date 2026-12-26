import type { Visitor } from "../visitor/index.js";
import type { Expression } from "./expressions.js";
import type { Statement } from "./statements.js";

// Universal primitive value types

/**
 * Arbitrary key/value data attached to an AST node.
 */
export type Metadata = Map<string, unknown>;

export type SerializeNode = {
  type: string;
  [key: string]: unknown;
}

/**
 * @hidden
 */
export abstract class ASTNode {
  /** @hidden */
  public loc?: SourceLocation;
  /** @hidden */
  public metadata: Metadata;

  constructor(loc?: SourceLocation, metadata?: Metadata) {
    this.loc = loc;
    this.metadata = metadata ?? new Map<string, unknown>();
  }

  public setMetadata(key: string, value: unknown): void {
    this.metadata.set(key, value);
  }

  public getMetadata(key: string): unknown {
    return this.metadata.get(key);
  }

  public hasMetadata(key: string): boolean {
    return this.metadata.has(key);
  }

  public is<T extends ASTNode>(nodeType: new (...args: never[]) => T): this is T {
    return this instanceof nodeType;
  }

  /** @hidden */
  abstract accept<R>(visitor: Visitor<R>): R;
  protected dispatchVisit<R>(visitor: Visitor<R>, callback?: (node: this) => R): R {
    return (callback != null) ? callback.call(visitor, this) : visitor.fallback(this)
  }
  /** @hidden */
  abstract toJSON(): SerializeNode;
}

/**
 * Source location information
 */
export class SourceLocation {
  constructor(
    public line: number,
    public column: number,
  ) {}
  public toJSON(): SerializeNode {
    return {
      type: "SourceLocation",
      line: this.line,
      column: this.column,
    };
  }
}

export type AST = Statement[];

/** What some code is parsed as part of. */
export interface ParseContext {
  /**
   * A program this parser returned, which the code belongs to: tests parsed
   * against the user's program, or an expression evaluated in it. A language
   * whose parsing depends on declarations reads them
   * from it; other languages ignore it.
   */
  program?: AST;
}

export interface YukigoParser {
  errors?: string[];
  parse(code: string, context?: ParseContext): AST;
  parseExpression(code: string, context?: ParseContext): Expression;
}
