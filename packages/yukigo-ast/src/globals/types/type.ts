import type { SimpleType, TypeApplication, TypeVar } from "./basic.js";
import type { ListType, TupleType } from "./collections.js";
import type { ConstrainedType, ParameterizedType } from "./constraints.js";

export type Type =
  | SimpleType
  | TypeVar
  | ListType
  | TypeApplication
  | TupleType
  | ParameterizedType
  | ConstrainedType;
