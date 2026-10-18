import type { Input, Print, Raise } from "../../globals/statements.js";
import type { TraverserClass, VisitorConstructor } from "../base.js";

export interface StatementIoVisitor<TReturn> {
  visitRaise(node: Raise): TReturn;
  visitPrint(node: Print): TReturn;
  visitInput(node: Input): TReturn;
}

export function StatementIoTraverser<TBase extends VisitorConstructor>(
  Base: TBase,
): TraverserClass<TBase, StatementIoVisitor<void>> {
  abstract class StatementIoTraverser
    extends Base
    implements StatementIoVisitor<void>
  {
    visitRaise(node: Raise): void {
      node.body.accept(this);
    }
    visitPrint(node: Print): void {
      node.expression.accept(this);
    }
    visitInput(node: Input): void {
      node.message.accept(this);
    }
  }
  return StatementIoTraverser as unknown as TraverserClass<
    TBase,
    StatementIoVisitor<void>
  >;
}
