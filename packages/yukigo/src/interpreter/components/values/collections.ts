/**
 * Sets and maps under the language's `Equal`. 
 * A number, string, char, boolean, atom or nil has a fingerprint, and two of them are
 * equal exactly when their fingerprints are, so those are found through an
 * index; any other value (a list, a data value, an object with its own `==`)
 * is compared with each element that has no fingerprint, in order.
 */
import { BindCommand, type ExecutionCommand, StepCommand } from "../kernel/commands.js";
import { YuMap } from "../../primitives/collections/YuMap.js";
import { YuSet } from "../../primitives/collections/YuSet.js";
import { YuAtom, YuBoolean, YuChar, YuNil, YuNumber, YuString, type YuValue } from "../../primitives/index.js";
import { boolean, isTrue } from "../../utils.js";
import { EqualityComparer } from "../EqualityComparer.js";
import type { RuntimeContext } from "../RuntimeContext.js";

/** A value's fingerprint, if equality on its kind is equality of the fingerprint. */
const PRINTS: Array<(value: YuValue) => string | undefined> = [
  (v) => (v instanceof YuNumber ? `n${typeof v.raw === "bigint" ? v.raw.toString() : String(v.value)}` : undefined),
  (v) => (v instanceof YuString || v instanceof YuChar ? `${v.kind}:${v.value}` : undefined),
  (v) => (v instanceof YuBoolean ? `b${String(v.value)}` : undefined),
  (v) => (v instanceof YuAtom ? `a${v.name}` : undefined),
  (v) => (v.isNil ? "nil" : undefined),
];

const fingerprint = (value: YuValue): string | undefined => {
  for (const print of PRINTS) {
    const text = print(value);
    if (text !== undefined) {
      return text;
    }
  }
  return undefined;
};

interface KeyIndex {
  readonly byPrint: Map<string, YuValue>;
  indexed: number;
}

/** Each key array's index, rebuilt when the array changed size behind it. */
const indexes = new WeakMap<YuValue[], KeyIndex>();

const indexOf = (keys: YuValue[]): KeyIndex => {
  const known = indexes.get(keys);
  if (known?.indexed === keys.length) {
    return known;
  }
  const byPrint = new Map<string, YuValue>();
  for (const key of keys) {
    const print = fingerprint(key);
    if (print !== undefined) {
      byPrint.set(print, key);
    }
  }
  const index = { byPrint, indexed: keys.length };
  indexes.set(keys, index);
  return index;
};

/** The position of a key equal to `value` in `keys`, or -1, to `then`. */
const locate = (keys: YuValue[], value: YuValue, ctx: RuntimeContext, then: (at: number) => ExecutionCommand): ExecutionCommand => {
  const print = fingerprint(value);
  if (print !== undefined) {
    const found = indexOf(keys).byPrint.get(print);
    return then(found === undefined ? -1 : keys.indexOf(found));
  }
  const next = (at: number): ExecutionCommand => {
    if (at >= keys.length) {
      return then(-1);
    }
    if (fingerprint(keys[at]) !== undefined) {
      return next(at + 1);
    }
    return new BindCommand(EqualityComparer.compare(keys[at], value, ctx), (eq) => (isTrue(eq) ? then(at) : next(at + 1)));
  };
  return next(0);
};

const insert = (keys: YuValue[], value: YuValue): void => {
  const index = indexOf(keys);
  keys.push(value);
  const print = fingerprint(value);
  if (print !== undefined) {
    index.byPrint.set(print, value);
  }
  index.indexed = keys.length;
};

const removeAt = (keys: YuValue[], at: number): void => {
  const index = indexOf(keys);
  const [removed] = keys.splice(at, 1);
  const print = fingerprint(removed);
  if (print !== undefined) {
    index.byPrint.delete(print);
  }
  index.indexed = keys.length;
};

/** Whether the set has an element equal to `value`. */
export const setHas = (set: YuSet, value: YuValue, ctx: RuntimeContext): ExecutionCommand =>
  locate(set.items, value, ctx, (at) => boolean(at >= 0));

/** Adds `value` unless the set has an equal element; answers whether it added it. */
export const setAdd = (set: YuSet, value: YuValue, ctx: RuntimeContext): ExecutionCommand =>
  locate(set.items, value, ctx, (at) => {
    if (at >= 0) {
      return boolean(false);
    }
    insert(set.items, value);
    return boolean(true);
  });

/** Removes the element equal to `value`; answers whether there was one. */
export const setRemove = (set: YuSet, value: YuValue, ctx: RuntimeContext): ExecutionCommand =>
  locate(set.items, value, ctx, (at) => {
    if (at < 0) {
      return boolean(false);
    }
    removeAt(set.items, at);
    return boolean(true);
  });

/** A set of `values`, each kept unless an earlier one is equal. */
export const buildSet = (values: readonly YuValue[], ctx: RuntimeContext): ExecutionCommand => {
  const set = new YuSet([]);
  const next = (index: number): ExecutionCommand =>
    index >= values.length ? new StepCommand(set) : new BindCommand(setAdd(set, values[index], ctx), () => next(index + 1));
  return next(0);
};

/** The value of the key equal to `key`, or nil. */
export const mapGet = (map: YuMap, key: YuValue, ctx: RuntimeContext): ExecutionCommand =>
  locate(map.keys, key, ctx, (at) => new StepCommand(at < 0 ? YuNil.getInstance() : map.values[at]));

/** Whether the map has a key equal to `key`. */
export const mapHas = (map: YuMap, key: YuValue, ctx: RuntimeContext): ExecutionCommand =>
  locate(map.keys, key, ctx, (at) => boolean(at >= 0));

/** Sets the value of `key`, replacing the value of an equal key. */
export const mapPut = (map: YuMap, key: YuValue, value: YuValue, ctx: RuntimeContext): ExecutionCommand =>
  locate(map.keys, key, ctx, (at) => {
    if (at >= 0) {
      map.values[at] = value;
    } else {
      insert(map.keys, key);
      map.values.push(value);
    }
    return new StepCommand(map);
  });

/** Removes the key equal to `key` and its value; answers whether there was one. */
export const mapRemove = (map: YuMap, key: YuValue, ctx: RuntimeContext): ExecutionCommand =>
  locate(map.keys, key, ctx, (at) => {
    if (at < 0) {
      return boolean(false);
    }
    removeAt(map.keys, at);
    map.values.splice(at, 1);
    return boolean(true);
  });

/** A map of `entries`, a repeated key keeping its last value. */
export const buildMap = (entries: ReadonlyArray<readonly [YuValue, YuValue]>, ctx: RuntimeContext): ExecutionCommand => {
  const map = new YuMap();
  const next = (index: number): ExecutionCommand =>
    index >= entries.length ? new StepCommand(map) : new BindCommand(mapPut(map, entries[index][0], entries[index][1], ctx), () => next(index + 1));
  return next(0);
};

/** Sets with the same elements, or maps with the same keys and equal values, under the language's `Equal`. */
export const collectionsEqual = (a: YuSet | YuMap, b: YuValue, ctx: RuntimeContext): ExecutionCommand =>
  a instanceof YuSet ? setsEqual(a, b, ctx) : mapsEqual(a, b, ctx);

const setsEqual = (a: YuSet, b: YuValue, ctx: RuntimeContext): ExecutionCommand => {
  if (!(b instanceof YuSet) || b.items.length !== a.items.length) {
    return boolean(false);
  }
  const next = (i: number): ExecutionCommand =>
    i >= a.items.length ? boolean(true) : new BindCommand(setHas(b, a.items[i], ctx), (has) => (isTrue(has) ? next(i + 1) : boolean(false)));
  return next(0);
};

const mapsEqual = (a: YuMap, b: YuValue, ctx: RuntimeContext): ExecutionCommand => {
  if (!(b instanceof YuMap) || b.size !== a.size) {
    return boolean(false);
  }
  const next = (i: number): ExecutionCommand =>
    i >= a.size
      ? boolean(true)
      : locate(b.keys, a.keys[i], ctx, (at) =>
          at < 0
            ? boolean(false)
            : new BindCommand(EqualityComparer.compare(a.values[i], b.values[at], ctx), (eq) => (isTrue(eq) ? next(i + 1) : boolean(false))),
        );
  return next(0);
};
