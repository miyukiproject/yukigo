import type {
  Disjunction,
  Exist,
  Fact,
  Findall,
  Forall,
  Not,
  Rule,
  UnifyOperation,
} from "yukigo-ast";
import { StopTraversalException } from "yukigo-ast";
import {
  AutoScoped,
  ScopedVisitor,
  InspectionVisitor,
  type VisitorConstructor,
} from "../../utils.js";

export class DeclaresFact extends InspectionVisitor {
  constructor(private readonly target?: string) {
    super();
  }
  visitFact(node: Fact): void {
    const bindingName = node.identifier.value;
    if (this.target == null || bindingName === this.target) {
      throw new StopTraversalException();
    }
  }
}
export class DeclaresRule extends InspectionVisitor {
  constructor(private readonly target?: string) {
    super();
  }
  visitRule(node: Rule): void {
    const bindingName = node.identifier.value;
    if (this.target == null || bindingName === this.target) {
      throw new StopTraversalException();
    }
  }
}
export class DeclaresPredicate extends InspectionVisitor {
  constructor(private readonly target?: string) {
    super();
  }
  visitFact(node: Fact): void {
    new DeclaresFact(this.target).visitFact(node);
  }
  visitRule(node: Rule): void {
    new DeclaresRule(this.target).visitRule(node);
  }
}
@AutoScoped
export class UsesFindall extends ScopedVisitor {
  visitFindall(_: Findall): void {
    throw new StopTraversalException();
  }
}
@AutoScoped
export class UsesForall extends ScopedVisitor {
  visitForall(_: Forall): void {
    throw new StopTraversalException();
  }
}
@AutoScoped
export class UsesNot extends ScopedVisitor {
  visitNot(_: Not): void {
    throw new StopTraversalException();
  }
  visitExist(node: Exist): void {
    if (node.identifier.value === "not") {
      throw new StopTraversalException();
    }
  }
  /** `X \= Y` is a negation too: `\+ X = Y`. */
  visitUnifyOperation(node: UnifyOperation): void {
    if (node.operator === "NotUnify") {
      throw new StopTraversalException();
    }
  }
}

@AutoScoped
export class UsesDisjunction extends ScopedVisitor {
  visitDisjunction(_node: Disjunction): void {
    throw new StopTraversalException();
  }
}

export const logicInspections: Record<string, VisitorConstructor> = {
  DeclaresFact,
  DeclaresRule,
  DeclaresPredicate,
  UsesFindall,
  HasFindall: UsesFindall,
  UsesForall,
  HasForall: UsesForall,
  UsesNot,
  HasNot: UsesNot,
  UsesDisjunction,
};
