import type {
  Constructor,
  Equation,
  Field,
  Function,
  NativeBody,
  Record,
  UnguardedBody,
} from "../../globals/statements.js";
import type { TraverserClass, VisitorConstructor } from "../base.js";

export interface StatementDeclarationsVisitor<TReturn> {
  visitField(node: Field): TReturn;
  visitConstructor(node: Constructor): TReturn;
  visitRecord(node: Record): TReturn;
  visitUnguardedBody(node: UnguardedBody): TReturn;
  visitNativeBody(node: NativeBody): TReturn;
  visitEquation(node: Equation): TReturn;
  visitFunction(node: Function): TReturn;
}

export function StatementDeclarationsTraverser<
  TBase extends VisitorConstructor,
>(
  Base: TBase,
): TraverserClass<TBase, StatementDeclarationsVisitor<void>> {
  abstract class StatementDeclarationsTraverser
    extends Base
    implements StatementDeclarationsVisitor<void>
  {
    visitField(node: Field): void {
      node.name?.accept(this);
      node.value.accept(this);
    }
    visitConstructor(node: Constructor): void {
      node.name.accept(this);
      this.traverseCollection(node.fields);
    }
    visitRecord(node: Record): void {
      node.name.accept(this);
      this.traverseCollection(node.contents);
      this.traverseCollection(node.deriving ?? []);
    }
    visitUnguardedBody(node: UnguardedBody): void {
      node.sequence.accept(this);
    }
    visitNativeBody(_: NativeBody): void {
      // Leaf node: nothing to traverse.
    }
    visitEquation(node: Equation): void {
      node.body.accept(this);
      this.traverseCollection(node.patterns);
      node.returnExpr?.accept(this);
    }
    visitFunction(node: Function): void {
      node.identifier.accept(this);
      this.traverseCollection(node.equations);
    }
  }
  return StatementDeclarationsTraverser as unknown as TraverserClass<
    TBase,
    StatementDeclarationsVisitor<void>
  >;
}
