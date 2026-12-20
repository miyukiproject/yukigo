import type {
  AtomPrimitive,
  BooleanPrimitive,
  CharPrimitive,
  ListPrimitive,
  NilPrimitive,
  NumberPrimitive,
  StringPrimitive,
  SymbolPrimitive,
} from "../globals/primitives.js";
import type { TraverserClass, VisitorConstructor } from "./base.js";

export interface PrimitiveVisitor<TReturn> {
  visitNumberPrimitive(node: NumberPrimitive): TReturn;
  visitBooleanPrimitive(node: BooleanPrimitive): TReturn;
  visitStringPrimitive(node: StringPrimitive): TReturn;
  visitListPrimitive(node: ListPrimitive): TReturn;
  visitNilPrimitive(node: NilPrimitive): TReturn;
  visitSymbolPrimitive(node: SymbolPrimitive): TReturn;
  visitCharPrimitive(node: CharPrimitive): TReturn;
  visitAtomPrimitive(node: AtomPrimitive): TReturn;
}

export function PrimitiveTraverser<TBase extends VisitorConstructor>(
  Base: TBase,
): TraverserClass<TBase, PrimitiveVisitor<void>> {
  abstract class PrimitiveTraverser
    extends Base
    implements PrimitiveVisitor<void>
  {
    visitAtomPrimitive(_: AtomPrimitive): void {
      // Leaf node: nothing to traverse.
    }
    visitNumberPrimitive(_: NumberPrimitive): void {
      // Leaf node: nothing to traverse.
    }
    visitBooleanPrimitive(_: BooleanPrimitive): void {
      // Leaf node: nothing to traverse.
    }
    visitStringPrimitive(_: StringPrimitive): void {
      // Leaf node: nothing to traverse.
    }
    visitListPrimitive(node: ListPrimitive): void {
      this.traverseCollection(node.value);
    }
    visitNilPrimitive(_: NilPrimitive): void {
      // Leaf node: nothing to traverse.
    }
    visitSymbolPrimitive(_: SymbolPrimitive): void {
      // Leaf node: nothing to traverse.
    }
    visitCharPrimitive(_: CharPrimitive): void {
      // Leaf node: nothing to traverse.
    }
  }
  return PrimitiveTraverser as unknown as TraverserClass<
    TBase,
    PrimitiveVisitor<void>
  >;
}
