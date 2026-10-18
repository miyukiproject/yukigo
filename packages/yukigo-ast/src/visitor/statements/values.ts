import type {
  Assignment,
  Sequence,
  Variable,
} from "../../globals/statements.js";
import type { TraverserClass, VisitorConstructor } from "../base.js";

export interface StatementValuesVisitor<TReturn> {
  visitSequence(node: Sequence): TReturn;
  visitVariable(node: Variable): TReturn;
  visitAssignment(node: Assignment): TReturn;
}

export function StatementValuesTraverser<TBase extends VisitorConstructor>(
  Base: TBase,
): TraverserClass<TBase, StatementValuesVisitor<void>> {
  abstract class StatementValuesTraverser
    extends Base
    implements StatementValuesVisitor<void>
  {
    visitSequence(node: Sequence): void {
      this.traverseCollection(node.statements);
    }
    visitVariable(node: Variable): void {
      node.identifier.accept(this);
      node.expression.accept(this);
      node.variableType?.accept(this);
    }
    visitAssignment(node: Assignment): void {
      node.identifier.accept(this);
      node.expression.accept(this);
    }
  }
  return StatementValuesTraverser as unknown as TraverserClass<
    TBase,
    StatementValuesVisitor<void>
  >;
}
