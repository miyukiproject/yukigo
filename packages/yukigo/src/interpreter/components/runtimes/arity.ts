import { DefaultPattern, type Pattern, RestPattern, VariablePattern } from "yukigo-ast";
import { InterpreterError } from "../../errors.js";
import type { RuntimeFunction } from "../../primitives/entities/RuntimeFunction.js";
import type { YuValue } from "../../primitives/index.js";

/** How many positional arguments an equation takes: from `min` to `max` (Infinity with a rest parameter). */
export interface ArityRange {
  min: number;
  max: number;
}

type Equations = readonly { patterns: readonly Pattern[] }[];

/** The parameters before a rest one, and the rest one if any (it is always the last). */
const split = (patterns: readonly Pattern[]): { fixed: readonly Pattern[]; rest?: RestPattern } => {
  const last = patterns.at(-1);
  return last instanceof RestPattern ? { fixed: patterns.slice(0, -1), rest: last } : { fixed: patterns };
};

export const arityOf = (patterns: readonly Pattern[]): ArityRange => {
  const { fixed, rest } = split(patterns);
  return {
    min: fixed.filter((p) => !(p instanceof DefaultPattern)).length,
    max: rest ? Infinity : fixed.length,
  };
};

/** The name a parameter can be given by in a call: a variable, or a default around one. */
const parameterName = (pattern: Pattern): string | undefined => {
  const inner = pattern instanceof DefaultPattern ? pattern.pattern : pattern;
  return inner instanceof VariablePattern ? inner.name.value : undefined;
};

/** What a parameter gets in a call: an argument, or its default value to evaluate. */
export type Slot = { value: YuValue } | { default: DefaultPattern };

/** Each parameter's slot for a call, and the arguments a rest parameter gets. */
export interface Assignment {
  slots: Slot[];
  fixed: readonly Pattern[];
  rest?: { pattern: RestPattern; values: YuValue[] };
}

/**
 * Fits a call's arguments to an equation's parameters: positional ones in
 * order, named ones by parameter name, defaults for those left out and the
 * extra positional ones to the rest parameter. Answers why it does not fit
 * as a message when a named argument is wrong, and undefined for a count
 * that does not fit.
 */
export const assignArguments = (
  patterns: readonly Pattern[],
  args: readonly YuValue[],
  named: ReadonlyMap<string, YuValue> = new Map(),
): Assignment | string | undefined => {
  const { fixed, rest } = split(patterns);
  if (args.length > fixed.length && rest === undefined) return undefined;

  const slots: (Slot | undefined)[] = fixed.map((_, i) => (i < args.length ? { value: args[i] } : undefined));
  for (const [name, value] of named) {
    const index = fixed.findIndex((p) => parameterName(p) === name);
    if (index === -1) return `has no parameter '${name}'`;
    if (slots[index] !== undefined) return `got '${name}' twice`;
    slots[index] = { value };
  }
  const filled: Slot[] = [];
  for (const [i, slot] of slots.entries()) {
    const pattern = fixed[i];
    if (slot !== undefined) filled.push(slot);
    else if (pattern instanceof DefaultPattern) filled.push({ default: pattern });
    else return undefined;
  }
  return {
    slots: filled,
    fixed,
    rest: rest && { pattern: rest, values: args.slice(fixed.length) },
  };
};

export const accepts = (
  patterns: readonly Pattern[],
  count: number,
  named?: ReadonlyMap<string, YuValue>,
): boolean => {
  const args = new Array<YuValue>(count);
  return typeof assignArguments(patterns, args, named) === "object";
};

const describeRange = ({ min, max }: ArityRange): string => {
  if (max === Infinity) return `at least ${min}`;
  if (min === max) return `${min}`;
  return `${min} to ${max}`;
};

/** `takes 2 arguments`, `takes 1 or 2 arguments`, `takes at least 1 argument`. */
export const describeArity = (equations: Equations): string => {
  const seen = new Set<string>();
  const ranges = equations
    .map((eq) => arityOf(eq.patterns))
    .sort((a, b) => a.min - b.min || a.max - b.max)
    .filter((r) => {
      const key = `${r.min}-${r.max}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  const last = ranges.at(-1)!;
  const singular = (last.max === Infinity ? last.min : last.max) === 1;
  return `takes ${ranges.map(describeRange).join(" or ")} argument${singular ? "" : "s"}`;
};

/**
 * The error a call no equation fits raises: what is wrong with a named
 * argument when that is the reason, and the arity otherwise.
 */
export const arityError = (
  name: string,
  equations: Equations,
  args: readonly YuValue[],
  named?: ReadonlyMap<string, YuValue>,
): InterpreterError => {
  const reason = equations
    .map((eq) => assignArguments(eq.patterns, args, named))
    .find((result) => typeof result === "string");
  const message = reason ?? `${describeArity(equations)}, got ${args.length + (named?.size ?? 0)}`;
  return new InterpreterError("Call", `'${name}' ${message}`);
};

/**
 * For a key `selector/arity` with no signature, the single overload
 * `selector/arity:signature` in `methods`. Several are an error: the call
 * does not say which one it means.
 */
const overloadFor = (methods: ReadonlyMap<string, RuntimeFunction>, key: string): RuntimeFunction | undefined => {
  if (key.includes(":")) return undefined;
  const overloads = [...methods].filter(([other]) => other.startsWith(`${key}:`));
  if (overloads.length > 1) {
    const [selector, arity] = [key.slice(0, key.lastIndexOf("/")), key.slice(key.lastIndexOf("/") + 1)];
    throw new InterpreterError("MethodDispatch", `ambiguous call to '${selector}' with ${arity} argument${arity === "1" ? "" : "s"}`);
  }
  return overloads[0]?.[1];
};

/**
 * The method a key `selector/arity` names in `methods`: the one declared with
 * that arity, else one of that selector whose parameters take that many
 * arguments (a rest parameter or defaults).
 */
export const methodForKey = (
  methods: ReadonlyMap<string, RuntimeFunction>,
  key: string,
): RuntimeFunction | undefined => {
  const exact = methods.get(key);
  return exact ?? overloadFor(methods, key) ?? byArgumentCount(methods, key);
};

/** A method of the key's selector whose parameters take the key's number of arguments. */
const byArgumentCount = (methods: ReadonlyMap<string, RuntimeFunction>, key: string): RuntimeFunction | undefined => {
  const slash = key.lastIndexOf("/");
  const count = Number(key.slice(slash + 1));
  if (slash <= 0 || !Number.isInteger(count)) {
    return undefined;
  }
  const selector = key.slice(0, slash);
  for (const [other, method] of methods) {
    const otherSlash = other.lastIndexOf("/");
    if (otherSlash > 0 && other.slice(0, otherSlash) === selector && method.equations.some((eq) => accepts(eq.patterns, count))) {
      return method;
    }
  }
  return undefined;
};
