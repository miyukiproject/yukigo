import type { TraverserClass, VisitorConstructor } from "./base.js";
import type { ExpressionCoreVisitor } from "./expressions/core.js";
import { ExpressionCoreTraverser } from "./expressions/core.js";
import type { ExpressionFunctionalVisitor } from "./expressions/functional.js";
import { ExpressionFunctionalTraverser } from "./expressions/functional.js";
import type { ExpressionGuardsVisitor } from "./expressions/guards.js";
import { ExpressionGuardsTraverser } from "./expressions/guards.js";
import type { ExpressionLogicVisitor } from "./expressions/logic.js";
import { ExpressionLogicTraverser } from "./expressions/logic.js";
import type { ExpressionObjectVisitor } from "./expressions/object.js";
import { ExpressionObjectTraverser } from "./expressions/object.js";

export interface ExpressionVisitor<TReturn>
  extends
    ExpressionCoreVisitor<TReturn>,
    ExpressionFunctionalVisitor<TReturn>,
    ExpressionGuardsVisitor<TReturn>,
    ExpressionLogicVisitor<TReturn>,
    ExpressionObjectVisitor<TReturn> {}

export function ExpressionTraverser<TBase extends VisitorConstructor>(
  Base: TBase,
): TraverserClass<TBase, ExpressionVisitor<void>> {
  return ExpressionObjectTraverser(
    ExpressionLogicTraverser(
      ExpressionFunctionalTraverser(
        ExpressionGuardsTraverser(ExpressionCoreTraverser(Base)),
      ),
    ),
  ) as unknown as TraverserClass<TBase, ExpressionVisitor<void>>;
}
