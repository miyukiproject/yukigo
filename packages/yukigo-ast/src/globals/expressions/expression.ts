import type {
  Application,
  CompositionExpression,
  Lambda,
} from "../../paradigms/functional.js";
import type { Cut, Disjunction, Exist, Findall, Forall, FunctorExpression, LogicVariable, Not } from "../../paradigms/logic.js";
import type { FieldAccess, Implement, New, OuterSelf, Self } from "../../paradigms/object.js";
import type { Operation } from "../operators.js";
import type { Primitive } from "../primitives.js";
import type { For, Print, Sequence } from "../statements.js";
import type { Assertion } from "../testing.js";
import type { TypeCast } from "../types.js";
import type {
  ConsExpression,
  ListComprehension,
  MapPrimitive,
  RangeExpression,
  SetPrimitive,
  TupleExpression,
} from "./collections.js";
import type { DataExpression, RecordUpdate } from "./data.js";
import type { Guard, GuardedExpression, Otherwise } from "./guards.js";

export type Expression =
  | Primitive
  | Operation
  | TupleExpression
  | SetPrimitive
  | MapPrimitive
  | Print
  | Otherwise
  | ConsExpression
  | Self
  | OuterSelf
  | Sequence
  | New
  | FieldAccess
  | Implement
  | DataExpression
  | RecordUpdate
  | CompositionExpression
  | Lambda
  | For
  | Application
  | Exist
  | Forall
  | Findall
  | Not
  | Disjunction
  | Cut
  | LogicVariable
  | FunctorExpression
  | Guard
  | GuardedExpression
  | TypeCast
  | ListComprehension
  | RangeExpression
  | Assertion;
