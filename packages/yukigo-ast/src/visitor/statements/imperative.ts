import type {
  EntryPoint,
  Enumeration,
  ForLoop,
  Procedure,
  Repeat,
  Structure,
  While,
} from "../../paradigms/imperative.js";
import type { Import } from "../../paradigms/modules.js";
import type { TraverserClass, VisitorConstructor } from "../base.js";

export interface StatementImperativeVisitor<TReturn> {
  visitStructure(node: Structure): TReturn;
  visitEntryPoint(node: EntryPoint): TReturn;
  visitImport(node: Import): TReturn;
  visitProcedure(node: Procedure): TReturn;
  visitEnumeration(node: Enumeration): TReturn;
  visitWhile(node: While): TReturn;
  visitRepeat(node: Repeat): TReturn;
  visitForLoop(node: ForLoop): TReturn;
}

export function StatementImperativeTraverser<
  TBase extends VisitorConstructor,
>(
  Base: TBase,
): TraverserClass<TBase, StatementImperativeVisitor<void>> {
  abstract class StatementImperativeTraverser
    extends Base
    implements StatementImperativeVisitor<void>
  {
    visitStructure(node: Structure): void {
      this.traverseCollection(node.elements);
    }
    visitEntryPoint(node: EntryPoint): void {
      node.identifier.accept(this);
      node.expression.accept(this);
    }
    visitImport(node: Import): void {
      this.traverseCollection([node.module, ...(node.names ?? []), ...(node.alias === undefined ? [] : [node.alias])]);
    }
    visitProcedure(node: Procedure): void {
      node.identifier.accept(this);
      this.traverseCollection(node.equations);
    }
    visitEnumeration(node: Enumeration): void {
      node.identifier.accept(this);
      this.traverseCollection(node.contents);
    }
    visitWhile(node: While): void {
      node.condition.accept(this);
      node.body.accept(this);
    }
    visitRepeat(node: Repeat): void {
      node.body.accept(this);
      node.count.accept(this);
    }
    visitForLoop(node: ForLoop): void {
      node.initialization.accept(this);
      node.condition.accept(this);
      node.update.accept(this);
      node.body.accept(this);
    }
  }
  return StatementImperativeTraverser as unknown as TraverserClass<
    TBase,
    StatementImperativeVisitor<void>
  >;
}
