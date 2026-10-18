import type { TraverserClass, VisitorConstructor } from "./base.js";
import type { StatementControlFlowVisitor } from "./statements/control-flow.js";
import { StatementControlFlowTraverser } from "./statements/control-flow.js";
import type { StatementDeclarationsVisitor } from "./statements/declarations.js";
import { StatementDeclarationsTraverser } from "./statements/declarations.js";
import type { StatementImperativeVisitor } from "./statements/imperative.js";
import { StatementImperativeTraverser } from "./statements/imperative.js";
import type { StatementIoVisitor } from "./statements/io.js";
import { StatementIoTraverser } from "./statements/io.js";
import type { StatementLogicVisitor } from "./statements/logic.js";
import { StatementLogicTraverser } from "./statements/logic.js";
import type { StatementOopVisitor } from "./statements/oop.js";
import { StatementOopTraverser } from "./statements/oop.js";
import type { StatementValuesVisitor } from "./statements/values.js";
import { StatementValuesTraverser } from "./statements/values.js";

export interface StatementVisitor<TReturn>
  extends
    StatementControlFlowVisitor<TReturn>,
    StatementDeclarationsVisitor<TReturn>,
    StatementImperativeVisitor<TReturn>,
    StatementIoVisitor<TReturn>,
    StatementLogicVisitor<TReturn>,
    StatementOopVisitor<TReturn>,
    StatementValuesVisitor<TReturn> {}

export function StatementTraverser<TBase extends VisitorConstructor>(
  Base: TBase,
): TraverserClass<TBase, StatementVisitor<void>> {
  return StatementOopTraverser(
    StatementLogicTraverser(
      StatementImperativeTraverser(
        StatementIoTraverser(
          StatementControlFlowTraverser(
            StatementValuesTraverser(StatementDeclarationsTraverser(Base)),
          ),
        ),
      ),
    ),
  ) as unknown as TraverserClass<TBase, StatementVisitor<void>>;
}
