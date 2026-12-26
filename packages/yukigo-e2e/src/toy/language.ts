/**
 * The toy language as a `LanguageDefinition`. Fixtures can give it a prelude
 * and turn on its error mapping, to check how the core assembles a language.
 */
import {
  type LanguageDefinition,
  type LogicSemantics,
  type MethodResolver,
  type NativeExtension,
  classResolver,
  classSideResolver,
  isRuntimeObject,
  nativeResolver,
  StepCommand,
  YuNil,
  YuArray,
  YuNumber,
  YuString,
  YuSet,
  YuMap,
  type YuValue,
  type ExecutionCommand,
  error,
  raise,
  setAdd,
  setHas,
  setRemove,
  mapGet,
  mapPut,
  mapRemove,
} from "yukigo";
import { ToyParser } from "./translator.js";

const notA = (what: string, value: YuValue): ExecutionCommand => raise(error("toy", `Expected a ${what}, got ${value.toString()}`));

/** Natives the toy's conformance fixtures declare with `native-fun` and `native-method`. */
const NATIVES: ReadonlyMap<string, NativeExtension> = new Map<string, NativeExtension>([
  ["double", (_self, args) => new StepCommand(new YuNumber(Number(args[0].toJSON()) * 2))],
  [
    "Box.peek",
    (self) =>
      new StepCommand(
        isRuntimeObject(self) ? (self.fields.get("content") ?? YuNil.getInstance()) : YuNil.getInstance(),
      ),
  ],
  ["Box.size/0", () => new StepCommand(new YuString("size/0"))],
  ["Box.size/1", (_self, args) => new StepCommand(new YuString(`size/1 ${String(args[0].toJSON())}`))],
  ["Box.label", () => new StepCommand(new YuString("any arity"))],
  ["set-add", (_self, [s, x], ctx) => (s instanceof YuSet ? setAdd(s, x, ctx) : notA("set", s))],
  ["set-has", (_self, [s, x], ctx) => (s instanceof YuSet ? setHas(s, x, ctx) : notA("set", s))],
  ["set-remove", (_self, [s, x], ctx) => (s instanceof YuSet ? setRemove(s, x, ctx) : notA("set", s))],
  ["map-put", (_self, [m, k, v], ctx) => (m instanceof YuMap ? mapPut(m, k, v, ctx) : notA("map", m))],
  ["map-get", (_self, [m, k], ctx) => (m instanceof YuMap ? mapGet(m, k, ctx) : notA("map", m))],
  ["map-remove", (_self, [m, k], ctx) => (m instanceof YuMap ? mapRemove(m, k, ctx) : notA("map", m))],
  ["map-keys", (_self, [m]) => (m instanceof YuMap ? new StepCommand(new YuArray([...m.keys])) : notA("map", m))],
  ["triple/1", (_self, args) => new StepCommand(new YuNumber(Number(args[0].toJSON()) * 3))],
  ["Number.negated", (self) => new StepCommand(new YuNumber(-Number(self.toJSON())))],
  // Native predicates: the solutions, each a list of the arguments' values.
  ["half/2", (_self, [n]) => new StepCommand(new YuArray([new YuArray([n, new YuNumber(Number(n.toJSON()) / 2)])]))],
  [
    "digit/1",
    (_self, [d]) =>
      new StepCommand(
        new YuArray([0, 1, 2].filter((i) => d.kind === "Variable" || Number(d.toJSON()) === i).map((i) => new YuArray([new YuNumber(i)]))),
      ),
  ],
]);

/**
 * A resolver of the toy's own: any value understands `describe`, which answers
 * its kind, and a number understands `negated`, shadowing its native when asked first.
 */
const toyResolver: MethodResolver = {
  resolve: ({ receiver, selector }) => {
    if (selector === "describe") {
      return { kind: "native", impl: (self) => new StepCommand(new YuString(self.kind)) };
    }
    if (selector === "negated" && receiver.kind === "Number") {
      return { kind: "native", impl: () => new StepCommand(new YuString("toy negated")) };
    }
    return undefined;
  },
};

const RESOLVERS = {
  natives: () => nativeResolver(),
  classes: (classOf: Record<string, string>) => classResolver(classOf),
  "class-side": () => classSideResolver(),
  toy: () => toyResolver,
} as const;

export interface ToyOptions {
  prelude?: string;
  mapErrors?: boolean;
  /** Resolvers to configure, in order. Unset leaves the core's default chain. */
  resolvers?: Array<keyof typeof RESOLVERS>;
  /** For the "classes" resolver, the class each value kind maps to. */
  classOf?: Record<string, string>;
  /** A string the language answers as its unit value. Unset leaves nil. */
  unit?: string;
  /** The modules an `import` can name, each with the prelude names it exports. */
  modules?: Record<string, string[]>;
  /** The logic policies. Unset leaves the core's defaults. */
  logic?: Pick<LogicSemantics, "occursCheck" | "unknownPredicate">;
}

export function toyLanguage({ prelude = "", mapErrors = false, resolvers, classOf = {}, unit, modules, logic }: ToyOptions = {}): LanguageDefinition {
  const parser = new ToyParser();
  return {
    contract: 1,
    name: "toy",
    syntax: {
      parse: (code) => parser.parse(code),
      parseExpression: (code) => parser.parseExpression(code),
    },
    prelude: {
      ast: parser.parse(prelude),
      natives: NATIVES,
      ...(modules !== undefined && { modules: new Map(Object.entries(modules)) }),
    },
    semantics: {
      evaluation: "strict",
      mutability: true,
      ...(resolvers && { methodResolvers: resolvers.map((name) => RESOLVERS[name](classOf)) }),
      ...(unit !== undefined && { unit: () => new YuString(unit) }),
      ...(logic !== undefined && { logic }),
    },
    ...(mapErrors && {
      errors: { toLanguageValue: (error) => new YuString(`toy error: ${error.context}`) },
    }),
  };
}
