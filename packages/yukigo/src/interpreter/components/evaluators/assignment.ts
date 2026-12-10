import { InterpreterError } from "../../errors.js";
import type { YuValue } from "../../primitives/index.js";
import { BindCommand, type ExecutionCommand, RaiseCommand, StepCommand } from "../kernel/commands.js";
import type { RuntimeContext } from "../RuntimeContext.js";

/**
 * Assigns the value of `value` to the binding `name` already has, as a
 * statement (`Assignment`) or as an expression (`AssignOperation`), and
 * answers the value. Assigning never declares: a name no frame binds is an
 * error, and a language that declares on first assignment emits a
 * `Variable` there. A field is assigned like any variable, since a method's
 * scope holds the receiver's own fields map.
 */
export const assign = (
  ctx: RuntimeContext,
  name: string,
  value: ExecutionCommand,
): ExecutionCommand => {
  if (!ctx.config.mutability) {
    return new RaiseCommand(
      new InterpreterError("Assignment", `Cannot reassign variable '${name}': mutability is disabled`),
    );
  }
  return new BindCommand(value, (result: YuValue) =>
    ctx.replace(name, result)
      ? new StepCommand(result)
      : new RaiseCommand(new InterpreterError("Assignment", `Cannot assign to undefined variable: ${name}`)),
  );
};
