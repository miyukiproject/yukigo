import type {
  Guard,
  GuardedExpression,
  Otherwise,
} from "../../globals/expressions.js";
import type { TraverserClass, VisitorConstructor } from "../base.js";

export interface ExpressionGuardsVisitor<TReturn> {
  visitGuardedExpression(node: GuardedExpression): TReturn;
  visitGuard(node: Guard): TReturn;
  visitOtherwise(node: Otherwise): TReturn;
}

export function ExpressionGuardsTraverser<TBase extends VisitorConstructor>(
  Base: TBase,
): TraverserClass<TBase, ExpressionGuardsVisitor<void>> {
  abstract class ExpressionGuardsTraverser
    extends Base
    implements ExpressionGuardsVisitor<void>
  {
    visitGuardedExpression(node: GuardedExpression): void {
      this.traverseCollection(node.guards);
    }
    visitGuard(node: Guard): void {
      node.condition.accept(this);
      node.body.accept(this);
    }
    visitOtherwise(_: Otherwise): void {
      // Leaf node: nothing to traverse.
    }
  }
  return ExpressionGuardsTraverser as unknown as TraverserClass<
    TBase,
    ExpressionGuardsVisitor<void>
  >;
}
