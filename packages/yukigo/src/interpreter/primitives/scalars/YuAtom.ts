import { type ExecutionCommand, StepCommand } from "../../components/kernel/commands.js";
import { UnsupportedOperation } from "../../errors.js";
import { boolean, raise } from "../../utils.js";
import { YuValue } from "../YuValue.js";
import { YuNumber } from "./YuNumber.js";

/**
 * An atom: a constant that is only its name. It is equal only to an atom of
 * the same name, and atoms are ordered by name.
 */
export class YuAtom extends YuValue {
  public readonly kind = "Atom";
  constructor(public readonly name: string) {
    super();
  }

  public equals(other: YuValue): ExecutionCommand {
    return boolean(other instanceof YuAtom && other.name === this.name);
  }

  public compare(other: YuValue): ExecutionCommand {
    if (!(other instanceof YuAtom)) {
      return raise(new UnsupportedOperation(this, "compare"));
    }
    return new StepCommand(new YuNumber(compareNames(this.name, other.name)));
  }

  public toString(): string {
    return this.name;
  }
  public toJSON(): string {
    return this.name;
  }
}

const compareNames = (a: string, b: string): number => {
  if (a === b) {
    return 0;
  }
  return a < b ? -1 : 1;
};
