import type {
  Attribute,
  Class,
  ObjectConstructor,
  Interface,
  Method,
  Object,
  PrimitiveMethod,
  Self,
  Super,
} from "../../paradigms/object.js";
import type { TraverserClass, VisitorConstructor } from "../base.js";

export interface StatementOopVisitor<TReturn> {
  visitSelf(node: Self): TReturn;
  visitSuper(node: Super): TReturn;
  visitMethod(node: Method): TReturn;
  visitObjectConstructor(node: ObjectConstructor): TReturn;
  visitPrimitiveMethod(node: PrimitiveMethod): TReturn;
  visitAttribute(node: Attribute): TReturn;
  visitObject(node: Object): TReturn;
  visitClass(node: Class): TReturn;
  visitInterface(node: Interface): TReturn;
}

export function StatementOopTraverser<TBase extends VisitorConstructor>(
  Base: TBase,
): TraverserClass<TBase, StatementOopVisitor<void>> {
  abstract class StatementOopTraverser
    extends Base
    implements StatementOopVisitor<void>
  {
    visitSelf(_: Self): void {
      // Leaf node: nothing to traverse.
    }
    visitSuper(_: Super): void {
      // Leaf node: nothing to traverse.
    }
    visitMethod(node: Method): void {
      node.identifier.accept(this);
      this.traverseCollection(node.equations);
    }
    visitObjectConstructor(node: ObjectConstructor): void {
      node.identifier?.accept(this);
      this.traverseCollection(node.equations);
    }
    visitPrimitiveMethod(node: PrimitiveMethod): void {
      this.traverseCollection(node.equations);
    }
    visitAttribute(node: Attribute): void {
      node.identifier.accept(this);
      node.expression.accept(this);
    }
    visitObject(node: Object): void {
      node.identifier.accept(this);
      node.expression.accept(this);
      node.extendsSymbol?.accept(this);
      this.traverseCollection(node.extendsArgs ?? []);
    }
    visitClass(node: Class): void {
      node.identifier.accept(this);
      node.expression.accept(this);
      node.extendsSymbol?.accept(this);
      this.traverseCollection(node.implementsNodes);
    }
    visitInterface(node: Interface): void {
      node.identifier.accept(this);
      this.traverseCollection(node.extendsSymbol);
      node.expression.accept(this);
    }
  }
  return StatementOopTraverser as unknown as TraverserClass<
    TBase,
    StatementOopVisitor<void>
  >;
}
