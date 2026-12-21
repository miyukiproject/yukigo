import type {
  ConsExpression,
  DataExpression,
  FieldExpression,
  Generator,
  LetInExpression,
  ListComprehension,
  MapPrimitive,
  NamedArgument,
  RangeExpression,
  RecordUpdate,
  SetPrimitive,
  TupleExpression,
} from "../../globals/expressions.js";
import type { TraverserClass, VisitorConstructor } from "../base.js";

export interface ExpressionCoreVisitor<TReturn> {
  visitTupleExpr(node: TupleExpression): TReturn;
  visitSetPrimitive(node: SetPrimitive): TReturn;
  visitMapPrimitive(node: MapPrimitive): TReturn;
  visitFieldExpr(node: FieldExpression): TReturn;
  visitDataExpr(node: DataExpression): TReturn;
  visitRecordUpdate(node: RecordUpdate): TReturn;
  visitConsExpr(node: ConsExpression): TReturn;
  visitLetInExpr(node: LetInExpression): TReturn;
  visitListComprehension(node: ListComprehension): TReturn;
  visitGenerator(node: Generator): TReturn;
  visitRangeExpression(node: RangeExpression): TReturn;
  visitNamedArgument(node: NamedArgument): TReturn;
}

export function ExpressionCoreTraverser<TBase extends VisitorConstructor>(
  Base: TBase,
): TraverserClass<TBase, ExpressionCoreVisitor<void>> {
  abstract class ExpressionCoreTraverser extends Base implements ExpressionCoreVisitor<void> {
    visitTupleExpr(node: TupleExpression): void {
      this.traverseCollection(node.elements);
    }
    visitSetPrimitive(node: SetPrimitive): void { this.traverseCollection(node.elements); }
    visitMapPrimitive(node: MapPrimitive): void { this.traverseCollection(node.entries.flat()); }
    visitFieldExpr(node: FieldExpression): void {
      node.name.accept(this);
      node.expression.accept(this);
    }
    visitDataExpr(node: DataExpression): void {
      node.name.accept(this);
      this.traverseCollection(node.contents);
    }
    visitRecordUpdate(node: RecordUpdate): void {
      node.expression.accept(this);
      this.traverseCollection(node.contents);
    }
    visitConsExpr(node: ConsExpression): void {
      node.head.accept(this);
      node.tail.accept(this);
    }
    visitLetInExpr(node: LetInExpression): void {
      node.expression.accept(this);
      node.declarations.accept(this);
    }
    visitListComprehension(node: ListComprehension): void {
      node.projection.accept(this);
      this.traverseCollection(node.generators);
    }
    visitGenerator(node: Generator): void {
      node.variable.accept(this);
      node.expression.accept(this);
    }
    visitRangeExpression(node: RangeExpression): void {
      node.start.accept(this);
      node.step?.accept(this);
      node.end?.accept(this);
    }
    visitNamedArgument(node: NamedArgument): void {
      node.identifier.accept(this);
      node.expression.accept(this);
    }
  }
  return ExpressionCoreTraverser as unknown as TraverserClass<TBase, ExpressionCoreVisitor<void>>;
}
