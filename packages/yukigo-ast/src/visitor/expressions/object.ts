import type { FieldAccess, Implement, New, OuterSelf, Send } from "../../paradigms/object.js";
import type { TraverserClass, VisitorConstructor } from "../base.js";

export interface ExpressionObjectVisitor<TReturn> {
  visitSend(node: Send): TReturn;
  visitNew(node: New): TReturn;
  visitImplement(node: Implement): TReturn;
  visitFieldAccess(node: FieldAccess): TReturn;
  visitOuterSelf(node: OuterSelf): TReturn;
}

export function ExpressionObjectTraverser<TBase extends VisitorConstructor>(
  Base: TBase,
): TraverserClass<TBase, ExpressionObjectVisitor<void>> {
  abstract class ExpressionObjectTraverser
    extends Base
    implements ExpressionObjectVisitor<void>
  {
    visitSend(node: Send): void {
      node.selector.accept(this);
      node.receiver.accept(this);
      this.traverseCollection(node.args);
    }
    visitNew(node: New): void {
      node.identifier.accept(this);
      this.traverseCollection(node.args);
      node.qualifier?.accept(this);
    }
    visitImplement(node: Implement): void {
      node.identifier.accept(this);
    }
    visitFieldAccess(node: FieldAccess): void {
      node.receiver.accept(this);
      node.name.accept(this);
    }
    visitOuterSelf(node: OuterSelf): void {
      node.className?.accept(this);
    }
  }
  return ExpressionObjectTraverser as unknown as TraverserClass<
    TBase,
    ExpressionObjectVisitor<void>
  >;
}
