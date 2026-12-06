import type { ASTNode } from "yukigo-ast";
import {
  RuntimeClass,
  type RuntimeObject,
  type YuValue,
} from "../../primitives/index.js";
import {
  BindCommand,
  type ExecutionCommand,
  StepCommand,
} from "../kernel/commands.js";
import { LogicEngine } from "../logic/LogicEngine.js";
import { RuntimeContext } from "../RuntimeContext.js";
import { EvaluatorBase } from "./BaseEvaluator.js";

export const getLogicEngine = (
  evaluator: EvaluatorBase,
  ctx: RuntimeContext,
): LogicEngine => new LogicEngine(evaluator, ctx);

export const getClassInitializers = (
  classDef: RuntimeClass,
  ctx: RuntimeContext,
): Map<string, any> => {
  const initializers = new Map<string, any>();
  const collect = (c: RuntimeClass) => {
    if (c.superclass) {
      const superDef = ctx.lookup(c.superclass);
      if (superDef && superDef instanceof RuntimeClass) {
        collect(superDef);
      }
    }
    for (const mixin of c.mixins) {
      const mixinDef = ctx.lookup(mixin);
      if (mixinDef && mixinDef instanceof RuntimeClass) {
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
      const superDef = ctx.lookup(c.superclass);
      if (superDef && superDef instanceof RuntimeClass) {
        collect(superDef);
      }
    }
    for (const mixin of c.mixins) {
      const mixinDef = ctx.lookup(mixin);
      if (mixinDef && mixinDef instanceof RuntimeClass) {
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

/**
 * Evaluates a field initializer of "target" with "self" and the fields already set in scope
 */
export const evaluateInitializer = (
  evaluator: EvaluatorBase,
  ctx: RuntimeContext,
  target: RuntimeObject,
  expr: ASTNode,
): ExecutionCommand => {
  ctx.pushEnv(target.createInitializerScope());
  return new BindCommand(evaluator.evaluate(expr), (value) => {
    ctx.popEnv();
    return new StepCommand(value);
  });
};
