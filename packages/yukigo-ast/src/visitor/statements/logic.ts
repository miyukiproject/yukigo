import type {
  Fact,
  LogicConstraint,
  Query,
  Rule,
} from "../../paradigms/logic.js";
import type { TraverserClass, VisitorConstructor } from "../base.js";

export interface StatementLogicVisitor<TReturn> {
  visitRule(node: Rule): TReturn;
  visitFact(node: Fact): TReturn;
  visitQuery(node: Query): TReturn;
  visitLogicConstraint(node: LogicConstraint): TReturn;
}

export function StatementLogicTraverser<TBase extends VisitorConstructor>(
  Base: TBase,
): TraverserClass<TBase, StatementLogicVisitor<void>> {
  abstract class StatementLogicTraverser
    extends Base
    implements StatementLogicVisitor<void>
  {
    visitRule(node: Rule): void {
      node.identifier.accept(this);
      this.traverseCollection(node.equations);
    }
    visitFact(node: Fact): void {
      node.identifier.accept(this);
      this.traverseCollection(node.patterns);
    }
    visitQuery(node: Query): void {
      this.traverseCollection(node.expressions);
    }
    visitLogicConstraint(node: LogicConstraint): void {
      node.expression.accept(this);
    }
  }
  return StatementLogicTraverser as unknown as TraverserClass<
    TBase,
    StatementLogicVisitor<void>
  >;
}
