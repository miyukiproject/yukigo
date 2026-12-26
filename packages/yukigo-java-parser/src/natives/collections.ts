/**
 * `ArrayList` and `HashMap`: classes of the prelude whose methods are natives
 * over storage kept beside each object. Map keys are equal when they are the
 * same primitive value or the same object: a key's own `equals` and
 * `hashCode` are not consulted.
 */
import {
  BindCommand,
  type ExecutionCommand,
  isRuntimeClass,
  isRuntimeObject,
  type NativeExtension,
  type RuntimeContext,
  RuntimeObject,
  YuArray,
  YuString,
  type YuValue,
} from "yukigo";
import { valueOf } from "./format.js";
import { javaThrow, type Natives, nil, number, numberOf, step, truth } from "./support.js";

const lists = new WeakMap<YuValue, YuValue[]>();
const maps = new WeakMap<YuValue, Map<unknown, [YuValue, YuValue]>>();

export const listItems = (list: YuValue): YuValue[] => {
  const known = lists.get(list);
  if (known !== undefined) {
    return known;
  }
  const items: YuValue[] = [];
  lists.set(list, items);
  return items;
};

const entries = (map: YuValue): Map<unknown, [YuValue, YuValue]> => {
  const known = maps.get(map);
  if (known !== undefined) {
    return known;
  }
  const created = new Map<unknown, [YuValue, YuValue]>();
  maps.set(map, created);
  return created;
};

/** Primitives are keyed by kind and value, objects by identity. */
const keyOf = (value: YuValue): unknown => (isRuntimeObject(value) ? value : `${value.kind}:${JSON.stringify(value.toJSON())}`);

const sameValue = (a: YuValue, b: YuValue): boolean => keyOf(a) === keyOf(b);

const outOfBounds = (ctx: RuntimeContext, index: number, size: number): ExecutionCommand =>
  javaThrow(ctx, "IndexOutOfBoundsException", `Index ${index} out of bounds for length ${size}`);

/** A native that reads an index of the list: it must be within bounds. */
const atIndex = (inclusive: boolean, body: (items: YuValue[], index: number, args: YuValue[]) => ExecutionCommand): NativeExtension =>
  (self, [index, ...args], ctx) => {
    const items = listItems(self);
    const i = numberOf(index);
    return i < 0 || i > items.length - (inclusive ? 0 : 1) ? outOfBounds(ctx, i, items.length) : body(items, i, args);
  };

/** A new `ArrayList` of the prelude holding `items`. */
const newList = (ctx: RuntimeContext, items: YuValue[]): ExecutionCommand => {
  const cls = ctx.globalEnv().head.get("ArrayList");
  const list = new RuntimeObject("ArrayList", "ArrayList", new Map(), new Map());
  lists.set(list, items);
  return cls !== undefined && isRuntimeClass(cls) ? step(list) : step(new YuArray(items));
};

/** `[a, b, c]`, each element as `String.valueOf` writes it. */
const listText = (items: YuValue[], ctx: RuntimeContext): ExecutionCommand => {
  const parts: string[] = [];
  const next = (index: number): ExecutionCommand => {
    const item = items.at(index);
    if (item === undefined) {
      return step(new YuString(`[${parts.join(", ")}]`));
    }
    return new BindCommand(valueOf(item, ctx), (written) => {
      parts.push(String(written.toJSON()));
      return next(index + 1);
    });
  };
  return next(0);
};

const indexOf = (items: YuValue[], value: YuValue): number => items.findIndex((item) => sameValue(item, value));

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
  "ArrayList.isEmpty/0": (self) => truth(listItems(self).length === 0),
  "ArrayList.contains/1": (self, [value]) => truth(indexOf(listItems(self), value) !== -1),
  "ArrayList.indexOf/1": (self, [value]) => number(indexOf(listItems(self), value)),
  "ArrayList.clear/0": (self) => {
    listItems(self).length = 0;
    return step(nil());
  },
  "ArrayList.addAll/1": (self, [other]) => {
    listItems(self).push(...listItems(other));
    return truth(true);
  },
  "ArrayList.toString/0": (self, _args, ctx) => listText(listItems(self), ctx),
};

const lookup = (map: YuValue, key: YuValue): YuValue => entries(map).get(keyOf(key))?.[1] ?? nil();

export const mapNatives: Natives = {
  "HashMap.put/2": (self, [key, value]) => {
    const previous = lookup(self, key);
    entries(self).set(keyOf(key), [key, value]);
    return step(previous);
  },
  "HashMap.get/1": (self, [key]) => step(lookup(self, key)),
  "HashMap.getOrDefault/2": (self, [key, fallback]) =>
    step(entries(self).has(keyOf(key)) ? lookup(self, key) : fallback),
  "HashMap.containsKey/1": (self, [key]) => truth(entries(self).has(keyOf(key))),
  "HashMap.remove/1": (self, [key]) => {
    const previous = lookup(self, key);
    entries(self).delete(keyOf(key));
    return step(previous);
  },
  "HashMap.size/0": (self) => number(entries(self).size),
  "HashMap.isEmpty/0": (self) => truth(entries(self).size === 0),
  "HashMap.clear/0": (self) => {
    entries(self).clear();
    return step(nil());
  },
  "HashMap.keySet/0": (self, _args, ctx) => newList(ctx, [...entries(self).values()].map(([key]) => key)),
  "HashMap.values/0": (self, _args, ctx) => newList(ctx, [...entries(self).values()].map(([, value]) => value)),
};
