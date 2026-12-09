import type {
  Assert,
  Equality,
  Failure,
  Test,
  TestGroup,
  Truth,
} from "../globals/testing.js";
import type { TraverserClass, VisitorConstructor } from "./base.js";

export interface TestingVisitor<TReturn> {
  visitTestGroup(node: TestGroup): TReturn;
  visitTest(node: Test): TReturn;
  visitAssert(node: Assert): TReturn;
  visitTruth(node: Truth): TReturn;
  visitEquality(node: Equality): TReturn;
  visitFailure(node: Failure): TReturn;
}

export function TestingTraverser<TBase extends VisitorConstructor>(
  Base: TBase,
): TraverserClass<TBase, TestingVisitor<void>> {
  abstract class TestingTraverser extends Base implements TestingVisitor<void> {
    visitTestGroup(node: TestGroup): void {
      node.name.accept(this);
      node.setup?.accept(this);
      node.group.accept(this);
    }
    visitTest(node: Test): void {
      node.name.accept(this);
      this.traverseCollection(node.args);
      node.body.accept(this);
    }
    visitAssert(node: Assert): void {
      node.negated.accept(this);
      node.body.accept(this);
    }
    visitTruth(node: Truth): void {
      node.body.accept(this);
    }
    visitEquality(node: Equality): void {
      node.expected.accept(this);
      node.value.accept(this);
    }
    visitFailure(node: Failure): void {
      node.func.accept(this);
      node.message.accept(this);
    }
  }
  return TestingTraverser as unknown as TraverserClass<
    TBase,
    TestingVisitor<void>
  >;
}
