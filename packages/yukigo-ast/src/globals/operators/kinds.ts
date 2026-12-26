export type ArithmeticBinaryOperator =
  | "Plus"
  | "Minus"
  | "Multiply"
  /** Real division, whatever the operands' types. */
  | "Divide"
  /** Integer division rounded toward zero (Java's `/` on ints, Haskell's `quot`, Prolog's `//`). */
  | "Quotient"
  /** The remainder with the sign of the dividend (Java's and JS's `%`, Haskell's `rem`). */
  | "Remainder"
  /** Integer division rounded toward negative infinity (Haskell's `div`, Python's `//`). */
  | "FloorDivide"
  /** The modulo with the sign of the divisor (Haskell's `mod`, Python's `%`). */
  | "Modulo"
  | "Power"
  | "Max"
  | "Min";
export type ArithmeticUnaryOperator =
  | "Round"
  | "Absolute"
  | "Ceil"
  | "Floor"
  | "Negation"
  | "Sqrt"
  | "ToString";

export type ComparisonOperatorType =
  | "Equal"
  | "NotEqual"
  | "Same"
  | "NotSame"
  | "Similar"
  | "NotSimilar"
  | "GreaterOrEqualThan"
  | "GreaterThan"
  | "LessOrEqualThan"
  | "LessThan";

export type LogicalBinaryOperator = "And" | "Or";
export type LogicalUnaryOperator = "Negation";

export type BitwiseBinaryOperator =
  | "BitwiseOr"
  | "BitwiseAnd"
  | "BitwiseLeftShift"
  | "BitwiseRightShift"
  | "BitwiseUnsignedRightShift"
  | "BitwiseXor";

export type BitwiseUnaryOperator = "BitwiseNot";

export type ListBinaryOperator =
  | "Push"
  | "Concat"
  | "Inject"
  | "Gather"
  | "Collect"
  | "AllSatisfy"
  | "AnySatisfy"
  | "Select"
  | "Detect"
  | "GetAt"
  | "Count"
  | "Slice"
  | "SetAt";

export type ListUnaryOperator = "Size" | "DetectMax" | "DetectMin" | "Flatten";

export type UnifyOperator = "Unify" | "NotUnify";

export type AssignOperator = "Assign";

export type StringBinaryOperator = "Concat";

export type UnaryOperator =
  | ArithmeticUnaryOperator
  | LogicalUnaryOperator
  | ListUnaryOperator;

export type BinaryOperator =
  | ArithmeticBinaryOperator
  | ComparisonOperatorType
  | LogicalBinaryOperator
  | BitwiseBinaryOperator
  | BitwiseUnaryOperator
  | AssignOperator
  | UnifyOperator
  | StringBinaryOperator
  | ListBinaryOperator;

export type Operator = UnaryOperator | BinaryOperator;
