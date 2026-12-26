import type {
  VariablePattern,
  LiteralPattern,
  ApplicationPattern,
  TuplePattern,
  ListPattern,
  FunctorPattern,
  AsPattern,
  WildcardPattern,
  UnionPattern,
  ConstructorPattern,
  ConsPattern,
  TypePattern,
  RestPattern,
  DefaultPattern,
} from "../globals/patterns.js";
import type { TraverserClass, VisitorConstructor } from "./base.js";

export interface PatternVisitor<TReturn> {
  visitVariablePattern(node: VariablePattern): TReturn;
  visitLiteralPattern(node: LiteralPattern): TReturn;
  visitApplicationPattern(node: ApplicationPattern): TReturn;
  visitTuplePattern(node: TuplePattern): TReturn;
  visitListPattern(node: ListPattern): TReturn;
  visitFunctorPattern(node: FunctorPattern): TReturn;
  visitAsPattern(node: AsPattern): TReturn;
  visitWildcardPattern(node: WildcardPattern): TReturn;
  visitUnionPattern(node: UnionPattern): TReturn;
  visitConstructorPattern(node: ConstructorPattern): TReturn;
  visitConsPattern(node: ConsPattern): TReturn;
  visitTypePattern(node: TypePattern): TReturn;
  visitRestPattern(node: RestPattern): TReturn;
  visitDefaultPattern(node: DefaultPattern): TReturn;
}

export function PatternTraverser<TBase extends VisitorConstructor>(
  Base: TBase,
): TraverserClass<TBase, PatternVisitor<void>> {
  abstract class PatternTraverser extends Base implements PatternVisitor<void> {
    visitVariablePattern(node: VariablePattern): void {
      node.name.accept(this);
    }
    visitLiteralPattern(node: LiteralPattern): void {
      node.name.accept(this);
    }
    visitApplicationPattern(node: ApplicationPattern): void {
      node.identifier.accept(this);
      this.traverseCollection(node.args);
    }
    visitTuplePattern(node: TuplePattern): void {
      this.traverseCollection(node.elements);
    }
    visitListPattern(node: ListPattern): void {
      this.traverseCollection(node.elements);
    }
    visitFunctorPattern(node: FunctorPattern): void {
      node.identifier.accept(this);
      this.traverseCollection(node.args);
    }
    visitAsPattern(node: AsPattern): void {
      this.traverseBinary(node);
    }
    visitWildcardPattern(_: WildcardPattern): void {
      // Leaf node: nothing to traverse.
    }
    visitUnionPattern(node: UnionPattern): void {
      this.traverseCollection(node.elements);
    }
    visitConstructorPattern(node: ConstructorPattern): void {
      this.traverseCollection(node.args);
    }
    visitConsPattern(node: ConsPattern): void {
      this.traverseBinary(node);
    }
    visitTypePattern(node: TypePattern): void {
      node.targetType.accept(this);
      node.innerPattern?.accept(this);
    }
    visitRestPattern(node: RestPattern): void {
      node.name.accept(this);
    }
    visitDefaultPattern(node: DefaultPattern): void {
      node.pattern.accept(this);
      node.value.accept(this);
    }
  }
  return PatternTraverser as unknown as TraverserClass<TBase, PatternVisitor<void>>;
}
