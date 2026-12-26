import type { SerializeNode, SourceLocation } from "../globals/generics.js";
import { ASTNode } from "../globals/generics.js";
import type { SymbolPrimitive } from "../globals/primitives.js";
import type { Visitor } from "../visitor/index.js";

/** What an `Import` takes from its module. */
export interface ImportOptions {
  /** Only these names; unset takes every name the module exports. */
  names?: SymbolPrimitive[];
  /** The prefix of qualified names: `alias.name`. */
  alias?: SymbolPrimitive;
  /** Bind only the qualified names (`alias.name`, or `module.name` with no alias). */
  qualified?: boolean;
}

/**
 * Brings the names a module of the language exports into the program.
 *
 * @example
 * import qualified Data.Char as C
 * @category Declarations
 */
export class Import extends ASTNode {
  /** @hidden */
  public module: SymbolPrimitive;
  /** @hidden */
  public names?: SymbolPrimitive[];
  /** @hidden */
  public alias?: SymbolPrimitive;
  /** @hidden */
  public qualified: boolean;

  constructor(module: SymbolPrimitive, options: ImportOptions = {}, loc?: SourceLocation) {
    super(loc);
    this.module = module;
    this.names = options.names;
    this.alias = options.alias;
    this.qualified = options.qualified ?? false;
  }
  public accept<R>(visitor: Visitor<R>): R {
    return this.dispatchVisit(visitor, visitor.visitImport);
  }
  public toJSON(): SerializeNode {
    return {
      type: "Import",
      module: this.module.toJSON(),
      ...(this.names !== undefined && { names: this.names.map((n) => n.toJSON()) }),
      ...(this.alias !== undefined && { alias: this.alias.toJSON() }),
      ...(this.qualified && { qualified: true }),
    };
  }
}
