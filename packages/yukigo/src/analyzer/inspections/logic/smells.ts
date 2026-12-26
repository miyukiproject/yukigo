import type { AssignOperation, Cut, UnifyOperation } from "yukigo-ast";
import {
  Exist,
  isYukigoPrimitive,
  StopTraversalException,
  SymbolPrimitive,
} from "yukigo-ast";
import {
  AutoScoped,
  ScopedVisitor,
  type VisitorConstructor,
} from "../../utils.js";

@AutoScoped
export class HasRedundantReduction extends ScopedVisitor {
  visitAssignOperation(node: AssignOperation): void {
    const left = node.left;
    const right = node.right;

    if (!left.is(SymbolPrimitive)) {
      return;
    }

    const redundantReductionParameters = isYukigoPrimitive(right);
    const redundantReductionFunctors = right.is(Exist);

    const isRedundant =
      redundantReductionParameters || redundantReductionFunctors;

    if (isRedundant) {
      throw new StopTraversalException();
    }
  }
}

@AutoScoped
export class UsesUnificationOperator extends ScopedVisitor {
  visitUnifyOperation(node: UnifyOperation): void {
    if (node.operator === "Unify") {
      throw new StopTraversalException();
    }
  }
}
@AutoScoped
export class UsesCut extends ScopedVisitor {
  visitCut(_node: Cut): void {
    throw new StopTraversalException();
  }
}
@AutoScoped
export class UsesFail extends ScopedVisitor {
  visitExist(node: Exist): void {
    if (node.identifier.value === "fail") {
      throw new StopTraversalException();
    }
  }
}

export const logicSmells: Record<string, VisitorConstructor> = {
  HasRedundantReduction,
  UsesCut,
  UsesFail,
  UsesUnificationOperator,
};
