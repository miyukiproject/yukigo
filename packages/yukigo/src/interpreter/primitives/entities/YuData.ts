import {
  BindCommand,
  type ExecutionCommand,
  StepCommand,
} from "../../components/kernel/commands.js";
import { boolean, error, raise } from "../../utils.js";
import { YuValue } from "../YuValue.js";
import { YuBoolean } from "../scalars/YuBoolean.js";
import { YuNumber } from "../scalars/YuNumber.js";

/** A constructor of an algebraic data type, as its declaration gives it. */
export interface DataConstructor {
  readonly name: string;
  /** The type it builds values of. */
  readonly typeName: string;
  /** Its position among the type's constructors, which orders their values. */
  readonly index: number;
  /** The name of each field, or undefined for a positional one. */
  readonly fieldNames: ReadonlyArray<string | undefined>;
}

/** How to walk two values' fields: each pair's `step`, whether its result decides, and the result otherwise. */
interface FieldWalk {
  step(a: YuValue, b: YuValue): ExecutionCommand;
  decided(result: YuValue): boolean;
  done: YuValue;
}

/** Walks the fields of two values of one constructor in order. */
const eachField = (left: YuData, right: YuData, walk: FieldWalk): ExecutionCommand => {
  const next = (index: number): ExecutionCommand => {
    if (index >= left.fields.length) {
      return new StepCommand(walk.done);
    }
    return new BindCommand(walk.step(left.fields[index], right.fields[index]), (result) =>
      walk.decided(result) ? new StepCommand(result) : next(index + 1),
    );
  };
  return next(0);
};

/**
 * A value of an algebraic data type: the constructor that built it and its
 * fields, in the constructor's order. Equality is structural; order is the
 * constructor's position in its type, then the fields.
 */
export class YuData extends YuValue {
  public readonly kind = "Data";

  constructor(
    public readonly ctor: DataConstructor,
    public readonly fields: readonly YuValue[],
  ) {
    super();
  }

  /** The type name, so a `TypePattern` of the type matches it. */
  public override getType(): string {
    return this.ctor.typeName;
  }

  /** Whether `other` was built by the same constructor of the same type. */
  public sameConstructor(other: YuValue): other is YuData {
    return (
      other instanceof YuData &&
      other.ctor.typeName === this.ctor.typeName &&
      other.ctor.name === this.ctor.name
    );
  }

  /** The position of the field named `name`, or -1. */
  public fieldIndex(name: string): number {
    return this.ctor.fieldNames.indexOf(name);
  }

  public equals(other: YuValue): ExecutionCommand {
    return this.sameConstructor(other)
      ? equalData(this, other, (a, b) => a.equals(b))
      : boolean(false);
  }

  public compare(other: YuValue): ExecutionCommand {
    if (!(other instanceof YuData) || other.ctor.typeName !== this.ctor.typeName) {
      return raise(error("Data.compare", `Cannot compare ${this.ctor.typeName} with ${other.getType()}`));
    }
    return compareData(this, other, (a, b) => a.compare(b));
  }

  public toJSON(keyOrSeen?: string | Set<YuValue>): unknown {
    const seen = keyOrSeen instanceof Set ? keyOrSeen : new Set<YuValue>();
    return {
      constructor: this.ctor.name,
      fields: this.fields.map((field) => field.toJSON(seen)),
    };
  }

  /** `Name field...`, with a nested value that has fields in parentheses. */
  /** Its text, each field written by `show`. */
  public write(show: (value: YuValue) => string): string {
    const fields = this.fields.map((field) => {
      const text = show(field);
      return field instanceof YuData && field.fields.length > 0 ? `(${text})` : text;
    });
    return [this.ctor.name, ...fields].join(" ");
  }

  public toString(seen = new Set<YuValue>()): string {
    if (seen.has(this)) {
      return this.ctor.name;
    }
    seen.add(this);
    const text = this.write((field) => field.toString(seen));
    seen.delete(this);
    return text;
  }
}

/** Whether two values of one constructor have equal fields, each pair compared with `equalFields`. */
export const equalData = (
  left: YuData,
  right: YuData,
  equalFields: (a: YuValue, b: YuValue) => ExecutionCommand,
): ExecutionCommand =>
  eachField(left, right, {
    step: equalFields,
    decided: (result) => result.toJSON() !== true,
    done: new YuBoolean(true),
  });

/**
 * Orders two values of one type: by the constructors' positions, then by the
 * fields, each pair compared with `compareFields`.
 */
export const compareData = (
  left: YuData,
  right: YuData,
  compareFields: (a: YuValue, b: YuValue) => ExecutionCommand,
): ExecutionCommand => {
  const byConstructor = left.ctor.index - right.ctor.index;
  if (byConstructor !== 0) {
    return new StepCommand(new YuNumber(byConstructor));
  }
  return eachField(left, right, {
    step: compareFields,
    decided: (result) => result.toJSON() !== 0,
    done: new YuNumber(0),
  });
};

export const isYuData = (value: YuValue): value is YuData => value instanceof YuData;
