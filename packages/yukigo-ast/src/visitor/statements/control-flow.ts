import type {
  Break,
  Case,
  Catch,
  Continue,
  For,
  If,
  Return,
  Switch,
  Try,
} from "../../globals/statements.js";
import type { TraverserClass, VisitorConstructor } from "../base.js";

export interface StatementControlFlowVisitor<TReturn> {
  visitIf(node: If): TReturn;
  visitReturn(node: Return): TReturn;
  visitSwitch(node: Switch): TReturn;
  visitCase(node: Case): TReturn;
  visitTry(node: Try): TReturn;
  visitCatch(node: Catch): TReturn;
  visitFor(node: For): TReturn;
  visitBreak(node: Break): TReturn;
  visitContinue(node: Continue): TReturn;
}

export function StatementControlFlowTraverser<
  TBase extends VisitorConstructor,
>(
  Base: TBase,
): TraverserClass<TBase, StatementControlFlowVisitor<void>> {
  abstract class StatementControlFlowTraverser
    extends Base
    implements StatementControlFlowVisitor<void>
  {
    visitIf(node: If): void {
      node.condition.accept(this);
      node.then.accept(this);
      node.elseExpr.accept(this);
    }
    visitReturn(node: Return): void {
      node.body?.accept(this);
    }
    visitSwitch(node: Switch): void {
      node.value.accept(this);
      this.traverseCollection(node.cases);
    }
    visitCase(node: Case): void {
      node.condition.accept(this);
      node.body.accept(this);
    }
    visitTry(node: Try): void {
      node.body.accept(this);
      this.traverseCollection(node.catchExpr);
      node.finallyExpr.accept(this);
    }
    visitCatch(node: Catch): void {
      node.body.accept(this);
      this.traverseCollection(node.patterns);
    }
    visitFor(node: For): void {
      node.body.accept(this);
      this.traverseCollection(node.statements);
    }
    visitBreak(node: Break): void {
      node.body?.accept(this);
    }
    visitContinue(node: Continue): void {
      node.body?.accept(this);
    }
  }
  return StatementControlFlowTraverser as unknown as TraverserClass<
    TBase,
    StatementControlFlowVisitor<void>
  >;
}
