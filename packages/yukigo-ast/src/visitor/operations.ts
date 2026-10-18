import type {
  ArithmeticUnaryOperation,
  ArithmeticBinaryOperation,
  ListUnaryOperation,
  ListBinaryOperation,
  ComparisonOperation,
  LogicalBinaryOperation,
  LogicalUnaryOperation,
  StringOperation,
  UnifyOperation,
  AssignOperation,
  BitwiseBinaryOperation,
  BitwiseUnaryOperation,
} from "../globals/operators.js";
import type {
  TraverserClass,
  VisitorConstructor,
} from "./base.js";

export interface OperationVisitor<TReturn> {
  visitArithmeticUnaryOperation(node: ArithmeticUnaryOperation): TReturn;
  visitArithmeticBinaryOperation(node: ArithmeticBinaryOperation): TReturn;
  visitListUnaryOperation(node: ListUnaryOperation): TReturn;
  visitListBinaryOperation(node: ListBinaryOperation): TReturn;
  visitComparisonOperation(node: ComparisonOperation): TReturn;
  visitLogicalBinaryOperation(node: LogicalBinaryOperation): TReturn;
  visitLogicalUnaryOperation(node: LogicalUnaryOperation): TReturn;
  visitBitwiseBinaryOperation(node: BitwiseBinaryOperation): TReturn;
  visitBitwiseUnaryOperation(node: BitwiseUnaryOperation): TReturn;
  visitStringOperation(node: StringOperation): TReturn;
  visitUnifyOperation(node: UnifyOperation): TReturn;
  visitAssignOperation(node: AssignOperation): TReturn;
}

export function OperationTraverser<TBase extends VisitorConstructor>(
  Base: TBase,
): TraverserClass<TBase, OperationVisitor<void>> {
  abstract class OperationTraverser
    extends Base
    implements OperationVisitor<void>
  {
    visitArithmeticUnaryOperation(node: ArithmeticUnaryOperation): void {
      this.traverseUnary(node);
    }
    visitArithmeticBinaryOperation(node: ArithmeticBinaryOperation): void {
      this.traverseBinary(node);
    }
    visitListUnaryOperation(node: ListUnaryOperation): void {
      this.traverseUnary(node);
    }
    visitListBinaryOperation(node: ListBinaryOperation): void {
      this.traverseBinary(node);
    }
    visitComparisonOperation(node: ComparisonOperation): void {
      this.traverseBinary(node);
    }
    visitLogicalBinaryOperation(node: LogicalBinaryOperation): void {
      this.traverseBinary(node);
    }
    visitLogicalUnaryOperation(node: LogicalUnaryOperation): void {
      this.traverseUnary(node);
    }
    visitBitwiseBinaryOperation(node: BitwiseBinaryOperation): void {
      this.traverseBinary(node);
    }
    visitBitwiseUnaryOperation(node: BitwiseUnaryOperation): void {
      this.traverseUnary(node);
    }
    visitStringOperation(node: StringOperation): void {
      this.traverseBinary(node);
    }
    visitUnifyOperation(node: UnifyOperation): void {
      this.traverseBinary(node);
    }
    visitAssignOperation(node: AssignOperation): void {
      this.traverseBinary(node);
    }
  }
  return OperationTraverser as unknown as TraverserClass<
    TBase,
    OperationVisitor<void>
  >;
}
