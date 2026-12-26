import { Sequence } from "../primitives/capabilities.js";
import { YuValue } from "../primitives/YuValue.js";
import { boolean, isTrue } from "../utils.js";
import {
  ExecutionCommand,
  BindCommand,
} from "./kernel/commands.js";
import { RuntimeFunction } from "../primitives/entities/RuntimeFunction.js";
import { compareData, equalData, YuData } from "../primitives/entities/YuData.js";
import { RuntimeContext } from "./RuntimeContext.js";
import { YuMap } from "../primitives/collections/YuMap.js";
import { YuSet } from "../primitives/collections/YuSet.js";
import { collectionsEqual } from "./values/collections.js";

/** The kind of sequence a value is, for `sequenceEquality: "by-kind"`: arrays and lazy lists are both lists. */
const sequenceKind = (value: YuValue): "string" | "tuple" | "list" =>
  value.kind === "String" ? "string" : value.kind === "Tuple" ? "tuple" : "list";

/**
 * Utility to perform deep equality checks between YuValues,
 * including lazy sequences, using polymorphic capabilities.
 */
const isCollection = (value: YuValue): value is YuSet | YuMap => value instanceof YuSet || value instanceof YuMap;

export class EqualityComparer {
  /**
   * Performs a deep equality check between two values.
   * If both are sequences, they are compared element by element lazily.
   */
  public static compare(
    a: YuValue,
    b: YuValue,
    ctx?: RuntimeContext,
    dispatch = true,
  ): ExecutionCommand {
    if (
      ctx &&
      a instanceof RuntimeFunction &&
      a.arity === 0 &&
      (a.pendingArgs?.length ?? 0) === 0
    ) {
      return new BindCommand(ctx.forceValue(a), (forcedA) =>
        this.compare(forcedA, b, ctx, dispatch),
      );
    }
    if (
      ctx &&
      b instanceof RuntimeFunction &&
      b.arity === 0 &&
      (b.pendingArgs?.length ?? 0) === 0
    ) {
      return new BindCommand(ctx.forceValue(b), (forcedB) =>
        this.compare(a, forcedB, ctx, dispatch),
      );
    }

    // Objects whose language lets them redefine equality (`==`) decide it.
    const message = dispatch ? ctx?.objRuntime.sendOperatorMessage("Equal", a, b) : undefined;
    if (message !== undefined) {
      return message;
    }

    if (a instanceof YuData) {
      return a.sameConstructor(b)
        ? equalData(a, b, (x, y) => this.compare(x, y, ctx))
        : boolean(false);
    }

    // Sets and maps are equal only to their own kind, in any order
    if (isCollection(a) || isCollection(b)) {
      return isCollection(a) && ctx !== undefined ? collectionsEqual(a, b, ctx) : a.equals(b);
    }

    const seqA = a.asSequence;
    const seqB = b.asSequence;

    if (seqA && seqB) {
      if (ctx?.config.values?.sequenceEquality === "by-kind" && sequenceKind(a) !== sequenceKind(b)) {
        return boolean(false);
      }
      return this.compareSequences(seqA, seqB, ctx);
    }

    const compA = a.asComparable;
    if (compA) return compA.equals(b);

    return boolean(a === b);
  }

  /**
   * Equality without asking the language for its own `==` on the values
   * themselves (their fields still ask): what a language's own `==` falls
   * back to, as Haskell's derived `Eq`.
   */
  public static structural(a: YuValue, b: YuValue, ctx: RuntimeContext): ExecutionCommand {
    return this.compare(a, b, ctx, false);
  }

  /**
   * Orders two values of one data type, forcing the fields it compares, as
   * `compare` does: negative, zero or positive.
   */
  public static order(a: YuData, b: YuData, ctx: RuntimeContext): ExecutionCommand {
    if (a.ctor.typeName !== b.ctor.typeName) {
      return a.compare(b);
    }
    return compareData(a, b, (x, y) =>
      new BindCommand(ctx.forceValue(x), (left) =>
        new BindCommand(ctx.forceValue(y), (right) =>
          left instanceof YuData && right instanceof YuData
            ? this.order(left, right, ctx)
            : left.compare(right),
        ),
      ),
    );
  }

  private static compareSequences(
    sA: Sequence | null,
    sB: Sequence | null,
    ctx?: RuntimeContext,
  ): ExecutionCommand {
    if (!sA && !sB) return boolean(true);

    // If one is null, the other must be empty to be equal
    if (!sA) {
      return new BindCommand(sB!.step(), (resB: YuValue) =>
        boolean(resB.isNil),
      );
    }
    if (!sB) {
      return new BindCommand(sA!.step(), (resA: YuValue) =>
        boolean(resA.isNil),
      );
    }

    return new BindCommand(sA.step(), (resA: YuValue) => {
      return new BindCommand(sB.step(), (resB: YuValue) => {
        // Use polymorphism (isNil) instead of instanceof YuNil
        if (resA.isNil && resB.isNil) return boolean(true);

        if (resA.isNil || resB.isNil) return boolean(false);

        // Use polymorphism (asStepResult) instead of instanceof LazyStepResult
        const stepResA = resA.asStepResult;
        const stepResB = resB.asStepResult;

        if (!stepResA || !stepResB) return boolean(false);

        // Compare heads recursively
        return new BindCommand(
          this.compare(stepResA.head as YuValue, stepResB.head as YuValue, ctx),
          (headsEqual) => {
            const areHeadsEqual = isTrue(headsEqual);
            if (!areHeadsEqual) return boolean(false);

            // Compare tails
            return this.compareSequences(stepResA.tail, stepResB.tail, ctx);
          },
        );
      });
    });
  }
}
