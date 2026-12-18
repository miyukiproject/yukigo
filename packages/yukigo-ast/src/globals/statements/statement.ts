import type { Yield } from "../../paradigms/functional.js";
import type {
  EntryPoint,
  Enumeration,
  ForLoop,
  Procedure,
  Repeat,
  Structure,
  While,
} from "../../paradigms/imperative.js";
import type { Import } from "../../paradigms/modules.js";
import type { Call, Clause, LogicConstraint } from "../../paradigms/logic.js";
import type {
  Attribute,
  Class,
  Interface,
  Method,
  Object,
  Send,
  Super,
} from "../../paradigms/object.js";
import type { TypeAlias, TypeSignature } from "../types.js";
import type { Assert, Test, TestGroup } from "../testing.js";
import type { If, Return, Switch } from "./conditionals.js";
import type { Raise, Try } from "./errors.js";
import type { Function } from "./functions.js";
import type { Break, Continue } from "./loops.js";
import type { Input, Print } from "./io.js";
import type { Record } from "./records.js";
import type { Assignment, Variable } from "./variables.js";

export type Statement =
  | EntryPoint
  | Import
  | Function
  | Clause
  | Procedure
  | TypeAlias
  | TypeSignature
  | Class
  | Object
  | Method
  | Super
  | Attribute
  | Interface
  | Switch
  | Send
  | Try
  | Return
  | Print
  | Input
  | Raise
  | Structure
  | Break
  | Continue
  | Call
  | Enumeration
  | Variable
  | Assignment
  | Yield
  | Record
  | If
  | Repeat
  | ForLoop
  | While
  | LogicConstraint
  | Assert
  | Test
  | TestGroup;
