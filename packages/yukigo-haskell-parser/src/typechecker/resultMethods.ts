/**
 * Methods whose class variable is only in their result, as `mempty` or
 * `read` (G4): no argument tells the run time which instance to use, so the
 * type checker tells it, rewriting each use to the instance's function.
 */
import type { SymbolPrimitive } from "yukigo-ast";
import type { Type, TypeVar } from "./checker.js";
import type { CoreHM } from "./core.js";

/** The name of a result-dispatched method's function for an instance type: `mempty@List`. */
export const instanceMethodName = (method: string, typeName: string): string => `${method}@${typeName}`;

/** The type variable of `type` constrained by `className`: the class variable of a method's type. */
export const classVariable = (type: Type, className: string): TypeVar | undefined => {
  if (type.type === "TypeVar") {
    return type.constraints.includes(className) ? type : undefined;
  }
  return type.args.map((arg) => classVariable(arg, className)).find((v) => v !== undefined);
};

interface Use {
  readonly method: string;
  typeName?: string;
}

/** The uses of result-dispatched methods in a program, and the type each one is used at. */
export class ResultMethodUses {
  private readonly uses = new Map<SymbolPrimitive, Use>();

  /** Records a use of a method whose class variable is `variable` in this use. */
  public watch(node: SymbolPrimitive, variable: TypeVar | undefined, core: CoreHM): void {
    const use = this.uses.get(node) ?? { method: node.value };
    this.uses.set(node, use);
    if (variable !== undefined) {
      core.watch(variable, (typeName) => {
        use.typeName = typeName;
      });
    }
  }

  /** Rewrites each use to its instance's function; an error for each use whose type stayed unknown. */
  public resolve(): string[] {
    const errors: string[] = [];
    for (const [node, use] of this.uses) {
      if (use.typeName === undefined) {
        errors.push(`Ambiguous type of '${use.method}': add a type signature that says which instance to use`);
      } else {
        node.value = instanceMethodName(use.method, use.typeName);
      }
    }
    return errors;
  }
}
