import type {
  Call,
  Exist,
  Findall,
  Forall,
  Goal,
  Not,
} from "../../paradigms/logic.js";
import type { TraverserClass, VisitorConstructor } from "../base.js";

export interface ExpressionLogicVisitor<TReturn> {
  visitCall(node: Call): TReturn;
  visitExist(node: Exist): TReturn;
  visitNot(node: Not): TReturn;
  visitFindall(node: Findall): TReturn;
  visitForall(node: Forall): TReturn;
  visitGoal(node: Goal): TReturn;
}

export function ExpressionLogicTraverser<TBase extends VisitorConstructor>(
  Base: TBase,
): TraverserClass<TBase, ExpressionLogicVisitor<void>> {
  abstract class ExpressionLogicTraverser
    extends Base
    implements ExpressionLogicVisitor<void>
  {
    visitCall(node: Call): void {
      node.callee.accept(this);
      this.traverseCollection(node.args);
    }
    visitExist(node: Exist): void {
      node.identifier.accept(this);
      this.traverseCollection(node.patterns);
    }
    visitNot(node: Not): void {
      node.expression.accept(this);
    }
    visitFindall(node: Findall): void {
      node.template.accept(this);
      node.goal.accept(this);
      node.bag.accept(this);
    }
    visitForall(node: Forall): void {
      node.condition.accept(this);
      node.action.accept(this);
    }
    visitGoal(node: Goal): void {
      node.identifier.accept(this);
      this.traverseCollection(node.args);
    }
  }
  return ExpressionLogicTraverser as unknown as TraverserClass<
    TBase,
    ExpressionLogicVisitor<void>
  >;
}
