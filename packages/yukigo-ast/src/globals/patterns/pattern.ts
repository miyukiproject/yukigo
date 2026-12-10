import type { ASTNode } from "../generics.js";
import type { ApplicationPattern, ConstructorPattern, FunctorPattern } from "./args.js";
import { BasePattern } from "./base.js";
import type { AsPattern, ConsPattern } from "./binary.js";
import type { ListPattern, TuplePattern, UnionPattern } from "./list-based.js";
import type { LiteralPattern, VariablePattern } from "./named.js";
import type { DefaultPattern, RestPattern, TypePattern, WildcardPattern } from "./special.js";

export type Pattern =
  | VariablePattern
  | LiteralPattern
  | ApplicationPattern
  | TuplePattern
  | ListPattern
  | FunctorPattern
  | AsPattern
  | WildcardPattern
  | ConstructorPattern
  | UnionPattern
  | ConsPattern
  | TypePattern
  | RestPattern
  | DefaultPattern;

export function isPattern(node: ASTNode): node is Pattern {
  return node instanceof BasePattern;
}
