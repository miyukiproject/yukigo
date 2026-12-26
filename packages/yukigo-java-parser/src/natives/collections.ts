/**
 * `ArrayList`'s indexed storage, kept beside each object. Everything that
 * compares elements is Java in the prelude (`prelude/util.ts`).
 */
import type { ExecutionCommand, NativeExtension, RuntimeContext, YuValue } from "yukigo";
import { javaThrow, type Natives, nil, number, numberOf, step, truth } from "./support.js";

const lists = new WeakMap<YuValue, YuValue[]>();

export const listItems = (list: YuValue): YuValue[] => {
  const known = lists.get(list);
  if (known !== undefined) {
    return known;
  }
  const items: YuValue[] = [];
  lists.set(list, items);
  return items;
};

const outOfBounds = (ctx: RuntimeContext, index: number, size: number): ExecutionCommand =>
  javaThrow(ctx, "IndexOutOfBoundsException", `Index ${index} out of bounds for length ${size}`);

/** A native that reads an index of the list: it must be within bounds. */
const atIndex = (inclusive: boolean, body: (items: YuValue[], index: number, args: YuValue[]) => ExecutionCommand): NativeExtension =>
  (self, [index, ...args], ctx) => {
    const items = listItems(self);
    const i = numberOf(index);
    return i < 0 || i > items.length - (inclusive ? 0 : 1) ? outOfBounds(ctx, i, items.length) : body(items, i, args);
  };

export const listNatives: Natives = {
  "ArrayList.add/1": (self, [value]) => {
    listItems(self).push(value);
    return truth(true);
  },
  "ArrayList.add/2": atIndex(true, (items, index, [value]) => {
    items.splice(index, 0, value);
    return step(nil());
  }),
  "ArrayList.get/1": atIndex(false, (items, index) => step(items[index])),
  "ArrayList.set/2": atIndex(false, (items, index, [value]) => step(items.splice(index, 1, value)[0])),
  "ArrayList.remove/1": atIndex(false, (items, index) => step(items.splice(index, 1)[0])),
  "ArrayList.size/0": (self) => number(listItems(self).length),
  "ArrayList.clear/0": (self) => {
    listItems(self).length = 0;
    return step(nil());
  },
};
