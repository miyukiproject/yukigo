import type { ASTNode } from "../globals/generics.js";
import type { BaseVisitor} from "./base.js";
import { TraverseBase } from "./base.js";
import type { ExpressionVisitor } from "./expressions.js";
import { ExpressionTraverser } from "./expressions.js";
import type { OperationVisitor } from "./operations.js";
import { OperationTraverser } from "./operations.js";
import type { PatternVisitor } from "./patterns.js";
import { PatternTraverser } from "./patterns.js";
import type { PrimitiveVisitor } from "./primitives.js";
import { PrimitiveTraverser } from "./primitives.js";
import type { StatementVisitor } from "./statements.js";
import { StatementTraverser } from "./statements.js";
import type { TypeVisitor } from "./types.js";
import { TypeTraverser } from "./types.js";
import type { TestingVisitor } from "./testing.js";
import { TestingTraverser } from "./testing.js";
import type { TypeClassVisitor } from "./typeclasses.js";
import { TypeClassTraverser } from "./typeclasses.js";

export * from "./base.js";
export * from "./expressions.js";
export * from "./operations.js";
export * from "./patterns.js";
export * from "./primitives.js";
export * from "./statements.js";
export * from "./types.js";
export * from "./testing.js";
export * from "./typeclasses.js";

export interface StrictVisitor<TReturn>
  extends
    BaseVisitor<TReturn>,
    ExpressionVisitor<TReturn>,
    OperationVisitor<TReturn>,
    PatternVisitor<TReturn>,
    PrimitiveVisitor<TReturn>,
    StatementVisitor<TReturn>,
    TypeVisitor<TReturn>,
    TestingVisitor<TReturn>,
    TypeClassVisitor<TReturn> {}

export type Visitor<TReturn> = Partial<StrictVisitor<TReturn>> & {
  fallback(node: ASTNode): TReturn;
};

export class StopTraversalException extends Error {
  constructor() {
    super("Inspection found, aborting traversal.");
  }
}

// Combine Traversal Logic via Mixins
export abstract class TraverseVisitor
  extends TypeClassTraverser(
    TestingTraverser(
      TypeTraverser(
        StatementTraverser(
          PatternTraverser(
            OperationTraverser(
              PrimitiveTraverser(ExpressionTraverser(TraverseBase)),
            ),
          ),
        ),
      ),
    ),
  )
  implements StrictVisitor<void> {}
