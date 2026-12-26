import type { AST, Expression, ParseContext, YukigoParser } from "yukigo-ast";
import { ClassTable } from "./lowering/classTable.js";
import { LoweringContext } from "./lowering/context.js";
import { lowerExpr } from "./lowering/expression.js";
import { lowerUnit } from "./lowering/program.js";
import { parseJavaExpression, parseUnit } from "./parser/parse.js";
import { buildPrelude } from "./prelude/index.js";

/**
 * Parses Java into yukigo's AST. Lowering needs the static types of the
 * classes a program uses, so each parse types its code against a class table
 * of its own: the prelude's classes, plus those of `context.program` when the
 * code is parsed against a program (a test file against the user's program).
 * The parser remembers which table each AST it returned was lowered with.
 */
export class YukigoJavaParser implements YukigoParser {
  public errors: string[] = [];
  private readonly preludeTable = new ClassTable();
  private readonly tables = new WeakMap<AST, ClassTable>();
  private preludeAst: AST | undefined;

  /** The prelude, lowered on first use. */
  public get prelude(): AST {
    this.preludeAst ??= buildPrelude(this.preludeTable);
    return this.preludeAst;
  }

  public parse(code: string, context?: ParseContext): AST {
    const table = this.tableFor(context).fork();
    const ast = lowerUnit(parseUnit(code), table);
    this.tables.set(ast, table);
    return ast;
  }

  /** An expression, typed against the classes of `context.program`, as if written in a static method of `Main`. */
  public parseExpression(code: string, context?: ParseContext): Expression {
    const ctx = new LoweringContext(this.tableFor(context), "Main");
    ctx.isStatic = true;
    return lowerExpr(parseJavaExpression(code), ctx).node;
  }

  /** The classes code parsed in `context` sees: its program's, else the prelude's. */
  private tableFor(context: ParseContext | undefined): ClassTable {
    void this.prelude;
    const program = context?.program;
    return (program === undefined ? undefined : this.tables.get(program)) ?? this.preludeTable;
  }
}

export { java } from "./language.js";
export { JavaSyntaxError } from "./parser/parse.js";
export { JavaUnsupported } from "./lowering/context.js";
export { javaNatives } from "./natives/index.js";
