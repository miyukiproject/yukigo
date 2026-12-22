import type { RuntimeClass, YuValue } from "../primitives/index.js";
import type { InterpreterError } from "../errors.js";
import type { EnvStack } from "../utils.js";
import { BindCommand, CatchCommand, type ExecutionCommand, RaiseCommand, StepCommand } from "./kernel/commands.js";
import type { RuntimeContext } from "./RuntimeContext.js";
import type { EvaluatorBase } from "./evaluators/BaseEvaluator.js";

/**
 * Initializes the fields of `cls` itself, in declaration order. Each
 * initializer sees the class as `self` and the class fields set so far, on top
 * of its member classes and the environment where the class was declared. The caller's environment
 * is restored afterwards, also when an initializer raises.
 */
export const initializeClassFields = (
  evaluator: EvaluatorBase,
  ctx: RuntimeContext,
  cls: RuntimeClass,
): ExecutionCommand => {
  const savedEnv = ctx.env;
  const restore = <T>(value: T): T => {
    ctx.setEnv(savedEnv);
    return value;
  };
  const initializers = [...cls.classFieldInitializers];
  const run = (index: number): ExecutionCommand => {
    if (index >= initializers.length) {
      return new StepCommand(restore(cls));
    }
    const [name, expression] = initializers[index];
    const head = new Map<string, YuValue>([["self", cls], ...cls.classFields])
    const tail = cls.memberScope ?? cls.scope ?? ctx.globalEnv()
    ctx.setEnv({ head, tail });
    return new BindCommand(evaluator.evaluate(expression), (value) => {
      cls.classFields.set(name, value);
      return run(index + 1);
    });
  };
  return new CatchCommand((raised: YuValue | InterpreterError) => new RaiseCommand(restore(raised)), run(0));
};

/** The class of `chain` (a class and its superclasses, in order) that declares the class field `name`. */
export const declaringClass = (chain: readonly RuntimeClass[], name: string): RuntimeClass | undefined =>
  chain.find((cls) => cls.classFields.has(name));

/**
 * The class fields of `chain` as scope frames on top of `tail`, the first
 * class innermost. Each frame is the class's live map, so an assignment to a
 * bare name writes the class that declares it.
 */
export const classFieldFrames = (chain: readonly RuntimeClass[], tail: EnvStack): EnvStack =>
  chain.reduceRight<EnvStack>(
    (rest, cls) => (cls.classFields.size === 0 ? rest : { head: cls.classFields, constants: cls.classConstantFields, tail: rest }),
    tail,
  );
