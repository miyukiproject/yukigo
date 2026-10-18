import type {
  ArithmeticBinaryOperation,
  BitwiseBinaryOperation,
  ListBinaryOperation,
  LogicalBinaryOperation,
} from "./binary.js";
import type { ComparisonOperation, StringOperation } from "./comparison.js";
import type { AssignOperation, UnifyOperation } from "./logic.js";
import type {
  ArithmeticUnaryOperation,
  BitwiseUnaryOperation,
  ListUnaryOperation,
  LogicalUnaryOperation,
} from "./unary.js";

export type BinaryOperation =
  | ArithmeticBinaryOperation
  | StringOperation
  | ListBinaryOperation
  | LogicalBinaryOperation
  | ComparisonOperation
  | UnifyOperation
  | AssignOperation
  | BitwiseBinaryOperation;

export type UnaryOperation =
  | ArithmeticUnaryOperation
  | ListUnaryOperation
  | LogicalUnaryOperation
  | BitwiseUnaryOperation;

export type Operation = BinaryOperation | UnaryOperation;
