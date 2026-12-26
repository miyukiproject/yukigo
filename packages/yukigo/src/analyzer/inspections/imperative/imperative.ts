import {
  StopTraversalException,
  type ASTNode,
  type Enumeration,
  type For,
  type ForLoop,
  type Procedure,
  type Repeat,
  type Switch,
  type While,
  type Yield,
} from "yukigo-ast";
import {
  AutoScoped,
  ScopedVisitor,
  InspectionVisitor,
  type VisitorConstructor,
} from "../../utils.js";

export class DeclaresEnumeration extends InspectionVisitor {
  private readonly enumName: string;
  constructor(enumName: string) {
    super();
    this.enumName = enumName;
  }
  visitEnumeration(node: Enumeration): void {
    if (node.identifier.value === this.enumName) {
      throw new StopTraversalException();
    }
  }
}
@AutoScoped
export class DeclaresProcedure extends ScopedVisitor {
  private readonly procedureName: string;
  constructor(procedureName: string, scope?: string) {
    super(scope);
    this.procedureName = procedureName;
  }
  visitProcedure(node: Procedure): void {
    if (node.identifier.value === this.procedureName) {
      throw new StopTraversalException();
    }
  }
}

class YieldFinder extends InspectionVisitor {
  visitYield(_node: Yield): void {
    throw new StopTraversalException();
  }
}

/** Whether `node` yields anywhere: a `For` whose body yields is a comprehension, not a loop. */
const yields = (node: ASTNode): boolean => {
  try {
    node.accept(new YieldFinder());
    return false;
  } catch (error) {
    if (error instanceof StopTraversalException) {
      return true;
    }
    throw error;
  }
};

/** A `For` over generators whose body does not yield (Mulang's `UsesForeach`). */
const isForeach = (node: For): boolean => !yields(node.body);

@AutoScoped
export class UsesForeach extends ScopedVisitor {
  visitFor(node: For): void {
    if (isForeach(node)) {
      throw new StopTraversalException();
    }
    super.visitFor(node);
  }
}
@AutoScoped
export class UsesForLoop extends ScopedVisitor {
  visitForLoop(_: ForLoop): void {
    throw new StopTraversalException();
  }
}
@AutoScoped
export class UsesWhile extends ScopedVisitor {
  visitWhile(_: While): void {
    throw new StopTraversalException();
  }
}
@AutoScoped
export class UsesRepeat extends ScopedVisitor {
  visitRepeat(_: Repeat): void {
    throw new StopTraversalException();
  }
}
@AutoScoped
export class UsesLoop extends ScopedVisitor {
  visitForLoop(_: ForLoop): void {
    throw new StopTraversalException();
  }
  visitWhile(_: While): void {
    throw new StopTraversalException();
  }
  visitRepeat(_: Repeat): void {
    throw new StopTraversalException();
  }
  visitFor(node: For): void {
    if (isForeach(node)) {
      throw new StopTraversalException();
    }
    super.visitFor(node);
  }
}
@AutoScoped
export class UsesSwitch extends ScopedVisitor {
  visitSwitch(_: Switch): void {
    throw new StopTraversalException();
  }
}

export const imperativeInspections: Record<string, VisitorConstructor> = {
  DeclaresEnumeration,
  DeclaresProcedure,
  UsesForLoop,
  UsesForeach,
  UsesRepeat,
  UsesWhile,
  UsesLoop,
  UsesSwitch,
};
