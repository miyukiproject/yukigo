import type { Object as ObjectNode } from "yukigo-ast";
import { RuntimeClass, type YuValue } from "../../primitives/index.js";
import { LogicEngine } from "../logic/LogicEngine.js";
import type { RuntimeContext } from "../RuntimeContext.js";
import type { EvaluatorBase } from "./BaseEvaluator.js";
import { lookupIn } from "../runtimes/ObjectRuntime.js";

export const getLogicEngine = (
  evaluator: EvaluatorBase,
  ctx: RuntimeContext,
): LogicEngine => new LogicEngine(evaluator, ctx);

/** A parent `name` of `cls`, looked up where `cls` was declared (a local or member class), or else globally. */
const parentOf = (cls: RuntimeClass, name: string, ctx: RuntimeContext): YuValue | undefined =>
  (cls.scope && lookupIn(cls.scope, name)) ?? ctx.lookup(name);

export const getClassInitializers = (
  classDef: RuntimeClass,
  ctx: RuntimeContext,
): Map<string, any> => {
  const initializers = new Map<string, any>();
  const collect = (c: RuntimeClass) => {
    if (c.superclass) {
      const superDef = parentOf(c, c.superclass, ctx);
      if (superDef instanceof RuntimeClass) {
        collect(superDef);
      }
    }
    for (const mixin of c.mixins) {
      const mixinDef = parentOf(c, mixin, ctx);
      if (mixinDef instanceof RuntimeClass) {
        collect(mixinDef);
      }
    }
    const cInitializers = c.fieldInitializers;
    if (cInitializers) {
      for (const [k, v] of cInitializers.entries()) {
        initializers.set(k, v);
      }
    }
  };
  collect(classDef);
  return initializers;
};

export const getClassFields = (
  classDef: RuntimeClass,
  ctx: RuntimeContext,
): Map<string, YuValue> => {
  const fields = new Map<string, YuValue>();
  const collect = (c: RuntimeClass) => {
    if (c.superclass) {
      const superDef = parentOf(c, c.superclass, ctx);
      if (superDef instanceof RuntimeClass) {
        collect(superDef);
      }
    }
    for (const mixin of c.mixins) {
      const mixinDef = parentOf(c, mixin, ctx);
      if (mixinDef instanceof RuntimeClass) {
        collect(mixinDef);
      }
    }
    for (const [k, v] of c.fields.entries()) {
      fields.set(k, v);
    }
  };
  collect(classDef);
  return fields;
};

/** The fields and field initializers an object inherits from its parents. */
export interface Inherited {
  fields: Map<string, YuValue>;
  initializers: Map<string, any>;
}

/** What an object inherits from `parents`; later parents override earlier ones. */
export const inheritedFrom = (parents: string[], ctx: RuntimeContext): Inherited => {
  const inherited: Inherited = { fields: new Map(), initializers: new Map() };
  for (const name of parents) {
    const parent = ctx.lookup(name);
    if (parent instanceof RuntimeClass) {
      getClassFields(parent, ctx).forEach((v, k) => inherited.fields.set(k, v));
      getClassInitializers(parent, ctx).forEach((v, k) => inherited.initializers.set(k, v));
    }
  }
  return inherited;
};

/** The parents of an object definition: its superclass, then its mixins. */
export const objectParents = (node: ObjectNode): string[] => {
  const mixins = node.includes.map((mixin) => mixin.value);
  return node.extendsSymbol === undefined ? mixins : [node.extendsSymbol.value, ...mixins];
};
