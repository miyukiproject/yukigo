import {
  BindCommand,
  type ExecutionCommand,
  RaiseCommand,
  StepCommand,
  RuntimeContext,
  InterpreterError,
  isRuntimeObject,
  isRuntimeClass,
  RuntimeFunction,
  YuArray,
  YuBoolean,
  YuNumber,
  YuString,
  YuNil,
  type YuValue,
  type RuntimeObject,
  EqualityComparer,
  error,
} from "yukigo";
/**
 * Natives implemented directly on yukigo's runtime: messages to yukigo
 * primitives (keyed by their kind, e.g. `Array.add`) and overrides
 * of upstream natives that the native bridge cannot run faithfully.
 */
export const CorePrimitiveExtensions: Record<
  string,
  (receiver: any, args: YuValue[], ctx: RuntimeContext) => any
> = {
  // ==================== LIST ====================
  // The upstream natives that change a list edit wollok-ts' own array, which a
  // view of a yukigo list cannot hand them, and find elements by identity,
  // which yukigo's numbers and strings do not keep: they run here instead.
  "List.add": (self: YuArray, args) => {
    self.items.push(args[0]);
    return new StepCommand(YuNil.getInstance());
  },

  "List.remove": (self: YuArray, args, ctx) => {
    const removeFrom = (index: number): ExecutionCommand => {
      if (index >= self.items.length) {
        return new StepCommand(YuNil.getInstance());
      }
      return new BindCommand(EqualityComparer.compare(self.items[index], args[0], ctx), (equal) => {
        if (equal instanceof YuBoolean && equal.value) {
          self.items.splice(index, 1);
          return new StepCommand(YuNil.getInstance());
        }
        return removeFrom(index + 1);
      });
    };
    return removeFrom(0);
  },

  "List.clear": (self: YuArray) => {
    self.items.splice(0, self.items.length);
    return new StepCommand(YuNil.getInstance());
  },

  /** Sorts in place: `closure.apply(a, b)` answers whether `a` goes before `b`. */
  "List.sortBy": (self: YuArray, args, ctx) => {
    const closure = args[0];
    const quickSort = (items: YuValue[]): ExecutionCommand => {
      if (items.length < 2) {
        return new StepCommand(new YuArray([...items]));
      }
      const [pivot, ...rest] = items;
      const before: YuValue[] = [];
      const after: YuValue[] = [];
      const partition = (index: number): ExecutionCommand => {
        if (index >= rest.length) {
          return new BindCommand(quickSort(before), (sortedBefore) =>
            new BindCommand(quickSort(after), (sortedAfter) =>
              new StepCommand(
                new YuArray([
                  ...(sortedBefore as YuArray).items,
                  pivot,
                  ...(sortedAfter as YuArray).items,
                ]),
              ),
            ),
          );
        }
        const item = rest[index];
        return new BindCommand(ctx.objRuntime.dispatch(closure, "apply", [item, pivot]), (goesBefore) => {
          (goesBefore instanceof YuBoolean && goesBefore.value ? before : after).push(item);
          return partition(index + 1);
        });
      };
      return partition(0);
    };
    return new BindCommand(quickSort(self.items), (sorted) => {
      self.items.splice(0, self.items.length, ...(sorted as YuArray).items);
      return new StepCommand(YuNil.getInstance());
    });
  },

  // ==================== DATE ====================
  // The upstream native compares field values by identity, which the native
  // bridge cannot preserve: compare day, month and year by value instead.
  "Date.==": (self: RuntimeObject, args) => {
    const other = args[0];
    if (!isRuntimeObject(other) || other.className !== self.className) {
      return new StepCommand(new YuBoolean(false));
    }
    const sameField = (field: string) =>
      (self.getField(field) as YuNumber).value ===
      (other.getField(field) as YuNumber).value;
    return new StepCommand(
      new YuBoolean(["day", "month", "year"].every(sameField)),
    );
  },

  // ==================== toString ====================

  // ==================== RUNTIMEFUNCTION EXTENSIONS ====================
  "RuntimeFunction.apply": (receiver: RuntimeFunction, args, ctx) => {
    return ctx.funcRuntime.apply(receiver, args);
  },

  // ==================== MIRROR (wollok.mirror) ====================
  // Implemented against yukigo's runtime: the native bridge hands natives a
  // read-only facade, which cannot give back the target's actual values.
  "ObjectMirror.resolve": (self: RuntimeObject, args) => {
    const target = self.getField("target");
    const name = (args[0] as YuString).value;
    const value =
      isRuntimeObject(target) && target.hasField(name)
        ? target.getField(name)
        : YuNil.getInstance();
    return new StepCommand(value);
  },

  "ObjectMirror.instanceVariables": (self: RuntimeObject, _args, ctx) => {
    const target = self.getField("target");
    const mirrorClass = ctx.lookup("InstanceVariableMirror");
    const mirrors: YuValue[] = [];
    if (isRuntimeObject(target) && isRuntimeClass(mirrorClass)) {
      for (const name of target.fields.keys()) {
        const mirror = mirrorClass.instantiate("InstanceVariableMirror");
        mirror.fields.set("target", target);
        mirror.fields.set("name", new YuString(name));
        mirrors.push(mirror);
      }
    }
    return new StepCommand(new YuArray(mirrors));
  },
};
