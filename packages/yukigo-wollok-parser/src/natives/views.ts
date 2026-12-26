import type {
  RuntimeClass,
  RuntimeContext,
  RuntimeObject,
  YuValue,
} from "yukigo";
import { Singleton } from "wollok-ts/dist/model.js";

/**
 * Views of yukigo values with the shape of wollok-ts runtime objects, which is
 * what the natives of wollok-ts read. Each view keeps the value it stands for.
 */

export const RAW = Symbol("yukigo value");

interface ModuleView {
  fullyQualifiedName: string;
  name: string;
  is(kind: unknown): boolean;
}

/** The parts of a wollok-ts RuntimeObject that natives read. */
export interface WollokView {
  readonly [RAW]: YuValue;
  id: number;
  innerValue: unknown;
  innerNumber?: number;
  innerString?: string;
  innerBoolean?: boolean;
  innerCollection?: WollokView[];
  module: ModuleView;
  get(field: string): WollokView | undefined;
  set(field: string, value: unknown): void;
  /** Used by natives to describe a value in their error messages. */
  getShortRepresentation(): string;
}

const isView = (value: unknown): value is WollokView =>
  typeof value === "object" && value !== null && RAW in value;

export const unwrap = (value: unknown): unknown =>
  isView(value) ? value[RAW] : value;

/*
 * The bundled builds carry their own copy of yukigo, so the values natives
 * get may come from another copy: recognise them by shape, never by class.
 */
export const isYukigoValue = (value: unknown): value is YuValue =>
  typeof value === "object" &&
  value !== null &&
  "isNil" in value &&
  typeof (value as YuValue).getType === "function";

const asObject = (value: YuValue): RuntimeObject | undefined =>
  typeof value === "object" &&
  "fields" in value &&
  "methods" in value &&
  "kind" in value
    ? (value as RuntimeObject)
    : undefined;

export const asClass = (value: unknown): RuntimeClass | undefined =>
  typeof value === "object" &&
  value !== null &&
  typeof (value as RuntimeClass).instantiate === "function"
    ? (value as RuntimeClass)
    : undefined;

const jsValueOf = (value: YuValue): unknown =>
  (value as { value?: unknown }).value;

const itemsOf = (value: YuValue): YuValue[] | undefined => {
  const items = (value as { items?: unknown }).items;
  return Array.isArray(items) ? (items as YuValue[]) : undefined;
};

/** wollok-ts gives every object an id; yukigo values get one on demand. */
const ids = new WeakMap<YuValue, number>();
let nextId = 0;
const idOf = (value: YuValue): number => {
  let id = ids.get(value);
  if (id === undefined) {
    id = nextId++;
    ids.set(value, id);
  }
  return id;
};

/**
 * Natives compare modules by identity (`aDate.module !== self.module`), as
 * wollok-ts does. Each module is cached by the entity that defines it: the
 * class of an instance, or the object itself otherwise. Being a WeakMap, the
 * cache goes away with the interpreter that created those entities.
 */
const moduleViews = new WeakMap<object, ModuleView>();
/** Values that are not objects (numbers, lists) share one module per kind. */
const kindModules = new Map<string, ModuleView>();

function moduleOwner(value: YuValue, ctx: RuntimeContext): object | undefined {
  const object = asObject(value);
  if (object === undefined) {
    return undefined;
  }
  if (object.origin !== "instance") {
    return object;
  }
  return asClass(ctx.globalEnv().head.get(object.className));
}

/** A Wollok named object (`object pepita {}`) is its own module. */
function moduleName(value: YuValue): string {
  const object = asObject(value);
  if (object === undefined) {
    return value.getType();
  }
  if (object.origin === "declared") {
    return object.identifier;
  }
  return object.className === "" ? "Object" : object.className;
}

function moduleView(value: YuValue, ctx: RuntimeContext): ModuleView {
  const owner = moduleOwner(value, ctx);
  const ofKind = asObject(value) === undefined;
  const cached = ofKind
    ? kindModules.get(moduleName(value))
    : owner && moduleViews.get(owner);
  if (cached !== undefined) {
    return cached;
  }
  const name = moduleName(value);
  const namedObject = asObject(value)?.origin === "declared";
  const module: ModuleView = {
    fullyQualifiedName: name,
    name,
    is: (kind: unknown) => kind === Singleton && namedObject,
  };
  if (ofKind) {
    kindModules.set(name, module);
  } else if (owner !== undefined) {
    moduleViews.set(owner, module);
  }
  return module;
}

/**
 * wollok-ts natives keep internal state in fields whose names are in angle
 * brackets (`<stackTrace>`, `<buckets>`), which no Wollok class declares. They
 * live here, beside the object, so they never show among its fields.
 */
const internalFields = new WeakMap<object, Map<string, YuValue>>();
const isInternal = (field: string): boolean => field.startsWith("<");

function getField(object: RuntimeObject | undefined, field: string): YuValue | undefined {
  if (object === undefined) {
    return undefined;
  }
  if (isInternal(field)) {
    return internalFields.get(object)?.get(field);
  }
  return object.hasField(field) ? object.getField(field) : undefined;
}

function setField(object: RuntimeObject | undefined, field: string, value: YuValue): void {
  if (object === undefined) {
    return;
  }
  if (!isInternal(field)) {
    object.setField(field, value);
    return;
  }
  const fields = internalFields.get(object) ?? new Map<string, YuValue>();
  fields.set(field, value);
  internalFields.set(object, fields);
}

const isIndex = (property: string | symbol): property is string =>
  typeof property === "string" && /^\d+$/.test(property);

/**
 * A yukigo list as natives use wollok-ts' arrays: reading an element gives its
 * view, and writing one (`push`, `splice`, `entry[1] = value`) stores the
 * value it stands for in the list itself.
 */
const liveCollection = (items: YuValue[], ctx: RuntimeContext): WollokView[] =>
  new Proxy(items, {
    get: (target, property, receiver) =>
      isIndex(property) && Number(property) < target.length
        ? viewOf(target[Number(property)], ctx)
        : Reflect.get(target, property, receiver),
    set: (target, property, element, receiver) =>
      isIndex(property)
        ? Reflect.set(target, property, unwrap(element), receiver)
        : Reflect.set(target, property, element, receiver),
  }) as unknown as WollokView[];

export function viewOf(value: YuValue, ctx: RuntimeContext): WollokView {
  const jsValue = jsValueOf(value);
  const object = asObject(value);
  return {
    [RAW]: value,
    id: idOf(value),
    innerValue: value.isNil ? null : jsValue,
    innerNumber: typeof jsValue === "number" ? jsValue : undefined,
    innerString: typeof jsValue === "string" ? jsValue : undefined,
    innerBoolean: typeof jsValue === "boolean" ? jsValue : undefined,
    get innerCollection() {
      const items = itemsOf(value);
      return items === undefined ? undefined : liveCollection(items, ctx);
    },
    module: moduleView(value, ctx),
    get: (field) => {
      const fieldValue = getField(object, field);
      return fieldValue === undefined ? undefined : viewOf(fieldValue, ctx);
    },
    set: (field, fieldValue) => {
      setField(object, field, unwrap(fieldValue) as YuValue);
    },
    getShortRepresentation: () => value.toString(),
  };
}
