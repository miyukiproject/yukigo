import type {
  Application,
  CompositionExpression,
  Lambda,
  Yield,
} from "../../paradigms/functional.js";
import type { TraverserClass, VisitorConstructor } from "../base.js";

export interface ExpressionFunctionalVisitor<TReturn> {
  visitCompositionExpression(node: CompositionExpression): TReturn;
  visitLambda(node: Lambda): TReturn;
  visitApplication(node: Application): TReturn;
  visitYield(node: Yield): TReturn;
}

export function ExpressionFunctionalTraverser<
  TBase extends VisitorConstructor,
>(
  Base: TBase,
): TraverserClass<TBase, ExpressionFunctionalVisitor<void>> {
  abstract class ExpressionFunctionalTraverser
    extends Base
    implements ExpressionFunctionalVisitor<void>
  {
    visitCompositionExpression(node: CompositionExpression): void {
      node.left.accept(this);
      node.right.accept(this);
    }
    visitLambda(node: Lambda): void {
      node.body.accept(this);
      this.traverseCollection(node.parameters);
    }
    visitApplication(node: Application): void {
      node.functionExpr.accept(this);
      node.parameter.accept(this);
    }
    visitYield(node: Yield): void {
      node.expression.accept(this);
    }
  }
  return ExpressionFunctionalTraverser as unknown as TraverserClass<
    TBase,
    ExpressionFunctionalVisitor<void>
  >;
}
