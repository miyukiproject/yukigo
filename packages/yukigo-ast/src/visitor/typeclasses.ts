import type { TypeClass, Instance } from "../paradigms/typeclasses.js";
import type { TraverserClass, VisitorConstructor } from "./base.js";

export interface TypeClassVisitor<TReturn> {
  visitTypeClass(node: TypeClass): TReturn;
  visitInstance(node: Instance): TReturn;
}

export function TypeClassTraverser<TBase extends VisitorConstructor>(
  Base: TBase,
): TraverserClass<TBase, TypeClassVisitor<void>> {
  abstract class TypeClassTraverser
    extends Base
    implements TypeClassVisitor<void>
  {
    visitTypeClass(node: TypeClass): void {
      this.traverseCollection(node.signatures);
    }
    visitInstance(node: Instance): void {
      this.traverseCollection(node.functions);
    }
  }
  return TypeClassTraverser as unknown as TraverserClass<
    TBase,
    TypeClassVisitor<void>
  >;
}
