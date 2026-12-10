import type { AST, Expression, YukigoParser } from "yukigo-ast";
import { ClassTable } from "./lowering/classTable.js";
import { LoweringContext } from "./lowering/context.js";
import { lowerExpr } from "./lowering/expression.js";
import { lowerUnit } from "./lowering/program.js";
import { parseJavaExpression, parseUnit } from "./parser/parse.js";
import { buildPrelude } from "./prelude/index.js";

/**
 * Parses Java into yukigo's AST. Lowering needs the static types of the
 * classes a program uses, so the parser remembers every class it has parsed:
 * a test file parsed after the program sees the program's classes. A class
 * parsed later replaces an earlier one with the same name.
 */
export class YukigoJavaParser implements YukigoParser {
  public errors: string[] = [];
  private readonly table = new ClassTable();
  private preludeAst: AST | undefined;

  /** The prelude, lowered on first use. */
  public get prelude(): AST {
    this.preludeAst ??= buildPrelude(this.table);
    return this.preludeAst;
  }

  public parse(code: string): AST {
    void this.prelude;
    return lowerUnit(parseUnit(code), this.table);
  }

  /** An expression, typed against the classes parsed so far, as if written in a static method of `Main`. */
  public parseExpression(code: string): Expression {
    void this.prelude;
    const ctx = new LoweringContext(this.table, "Main");
    ctx.isStatic = true;
    return lowerExpr(parseJavaExpression(code), ctx).node;
  }
}

export { java } from "./language.js";
export { JavaSyntaxError } from "./parser/parse.js";
export { JavaUnsupported } from "./lowering/context.js";
export { javaNatives } from "./natives/index.js";
