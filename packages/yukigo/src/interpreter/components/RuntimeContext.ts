import { FunctionRuntime } from "./runtimes/FunctionRuntime.js";
import type { EntryPoint } from "yukigo-ast";
import { LazyRuntime } from "./runtimes/LazyRuntime.js";
import { ObjectRuntime } from "./runtimes/ObjectRuntime.js";
import {
  createGlobalEnv,
  Environment,
  EnvStack,
} from "../utils.js";
import { InterpreterError, UnboundVariable } from "../errors.js";
import { YuValue } from "../primitives/YuValue.js";
import { YukigoHook } from "./hooks/YukigoHook.js";

import { RuntimeFunction, YuNumber } from "../primitives/index.js";
import type { Raw } from "./values/domains.js";
import { type NumericTypes, numericTypes } from "./values/numericTypes.js";
import {
  ExecutionCommand,
  StepCommand,
  BindCommand,
} from "./kernel/commands.js";
import { InterpreterConfig } from "../../utils/helpers.js";
import { Evaluator } from "./evaluators/BaseEvaluator.js";

function assertReassignable(frame: EnvStack, name: string): void {
  if (frame.constants?.has(name) === true) {
    throw new InterpreterError("Assignment", `Cannot reassign constant '${name}'`);
  }
}

/** `constants` with `name` added or removed; the set itself is not changed. */
function markConstant(
  constants: ReadonlySet<string> | undefined,
  name: string,
  constant: boolean,
): ReadonlySet<string> | undefined {
  if (constant === (constants?.has(name) === true)) {
    return constants;
  }
  const updated = new Set(constants);
  if (constant) {
    updated.add(name);
  } else {
    updated.delete(name);
  }
  return updated;
}

export const DefaultConfiguration: InterpreterConfig = {
  nativeProviders: new Map(),
  lazyLoading: false,
  debug: false,
  outputMode: "first",
  mutability: true,
};

export type EvaluatorFactory = (ctx: RuntimeContext) => Evaluator;

export class UninitializedConfig extends Error {
  constructor() {
    super(
      "GlobalConfig was not initialized. You must call initialize() first.",
    );
  }
}
export class ReinitializedConfig extends Error {
  constructor() {
    super(
      "GlobalConfig is already initialized. You cannot change it at execution.",
    );
  }
}

export interface LogicState {
  variableCounter: number;
  idToName: Map<number, string>;
}

export class RuntimeContext {
  public readonly config: InterpreterConfig = DefaultConfiguration;
  public env: EnvStack;
  /** Where `Interpreter.run` starts, if the program declares one. */
  public entryPoint?: EntryPoint;
  public lazyRuntime: LazyRuntime;
  public funcRuntime: FunctionRuntime;
  public objRuntime: ObjectRuntime;
  public evaluatorFactory?: EvaluatorFactory;
  public logicState?: LogicState;

  public dispatchHook<K extends keyof YukigoHook>(
    eventName: K,
    ...args: Parameters<NonNullable<YukigoHook[K]>>
  ): ReturnType<NonNullable<YukigoHook[K]>>[] {
    const results: any[] = [];
    if (this.config.hooks) {
      for (const hook of this.config.hooks) {
        if (hook[eventName]) {
          results.push((hook[eventName] as Function)(...args));
        }
      }
    }
    return results;
  }

  constructor(config?: Partial<InterpreterConfig>) {
    this.config = Object.freeze({ ...DefaultConfiguration, ...config });
    this.lazyRuntime = new LazyRuntime(this);
    this.funcRuntime = new FunctionRuntime(this);
    this.objRuntime = new ObjectRuntime(this);
    this.env = createGlobalEnv();
  }

  /** The language's numeric types */
  public get numbers(): NumericTypes {
    return numericTypes(this.config.values?.numbers);
  }

  /** A number of the language: of the named type, else of its integer or real literal type by the value. */
  public number(raw: Raw, type?: string): YuNumber {
    return new YuNumber(raw, type === undefined ? this.numbers.literal(raw) : this.numbers.get(type));
  }


  public setEnv(env: EnvStack) {
    this.env = env;
  }

  public forceValue(val: YuValue): ExecutionCommand {
    if (
      val instanceof RuntimeFunction &&
      val.arity === 0 &&
      (val.pendingArgs?.length ?? 0) === 0
    ) {
      return new BindCommand(this.funcRuntime.apply(val, []), (res) =>
        this.forceValue(res),
      );
    }
    return new StepCommand(val);
  }
  public isDefined(name: string): boolean {
    let current: EnvStack | null = this.env;

    while (current !== null) {
      if (current.head.has(name)) return true;
      current = current.tail;
    }

    return false;
  }
  public pushEnv(frame: Environment = new Map()) {
    this.env = {
      head: frame,
      tail: this.env,
    };
  }
  public replace(
    name: string,
    value: YuValue,
    onReplace?: (env: Environment) => void,
  ): boolean {
    let current: EnvStack | null = this.env;

    while (current !== null) {
      if (current.head.has(name)) {
        assertReassignable(current, name);
        current.head.set(name, value);
        if (onReplace) onReplace(current.head);
        return true;
      }
      current = current.tail;
    }

    return false;
  }
  public popEnv() {
    if (!this.env.tail)
      throw new Error(
        "Runtime Error: Cannot pop the global environment scope.",
      );
    this.env = this.env.tail;
  }
  public lookup(name: string): YuValue {
    let current: EnvStack | null = this.env;

    while (current !== null) {
      if (current.head.has(name)) return current.head.get(name) as YuValue;
      current = current.tail;
    }

    throw new UnboundVariable(name);
  }
  public remove(name: string): void {
    this.env.head.delete(name);
  }
  /** Declares `name` in the current frame; declaring again is not assigning. */
  public define(name: string, value: YuValue, constant = false): void {
    this.env.head.set(name, value);
    this.env.constants = markConstant(this.env.constants, name, constant);
  }
  /** The outermost frame of the environment, where global definitions live. */
  public globalEnv(): EnvStack {
    let current = this.env;
    while (current.tail !== null) {
      current = current.tail;
    }
    return current;
  }

  public defineGlobal(name: string, value: YuValue): void {
    this.globalEnv().head.set(name, value);
  }

  public cloneEnv(env?: EnvStack): EnvStack {
    const target = env ?? this.env;
    return {
      head: new Map(target.head),
      tail: target.tail ? this.cloneEnv(target.tail) : null,
      constants: target.constants,
    };
  }

  public clone(env?: EnvStack): RuntimeContext {
    const target = env ?? this.env;
    const newCtx = new RuntimeContext(this.config);
    newCtx.setEnv(this.cloneEnv(target));
    newCtx.logicState = this.logicState; // share logic state
    newCtx.evaluatorFactory = this.evaluatorFactory;
    return newCtx;
  }
}
