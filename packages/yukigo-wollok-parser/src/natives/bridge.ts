import {
  BindCommand,
  type ExecutionCommand,
  type NativeExtension,
  type RuntimeContext,
  StepCommand,
  error,
  raise,
  YuArray,
  YuSet,
  YuBoolean,
  YuNil,
  YuNumber,
  YuString,
  type YuValue,
} from "yukigo";
import {
  asClass,
  isYukigoValue,
  unwrap,
  viewOf,
  type WollokView,
} from "./views.js";

/**
 * Runs the natives of wollok-ts, written against its own runtime model, on
 * yukigo's runtime.
 *
 * Natives only ever see views of yukigo values (`self`, arguments, and
 * whatever `reify`, `send`, `instantiate` or `get` answers). Each view keeps
 * the value it stands for, so anything a native hands back to yukigo (its
 * result, the arguments of `send`, the fields of `instantiate`) is unwrapped
 * first.
 */


// eslint-disable-next-line @typescript-eslint/no-explicit-any
type NativeFunction = (this: NativeContext, ...args: any[]) => Generator;
export type NativeSpecs = Record<string, Record<string, NativeFunction>>;


const FROM_JAVASCRIPT: Partial<Record<string, (value: unknown) => YuValue>> = {
  number: (value) => new YuNumber(value as number),
  string: (value) => new YuString(value as string),
  boolean: (value) => new YuBoolean(value as boolean),
};

/**
 * Natives signal invalid arguments by throwing; turn that into an interpreter
 * error the program can catch.
 */
const nativeFailure = (native: string, failure: unknown): ExecutionCommand =>
  raise(
    error(native, failure instanceof Error ? failure.message : String(failure)),
  );

/** A method as natives find it in the environment, to `invoke` it later. */
interface MethodReference {
  className: string;
  selector: string;
}

const simpleName = (fqn: string): string => fqn.slice(fqn.lastIndexOf(".") + 1);

/** The parts of a wollok-ts Evaluation that natives use, as `this`. */
class NativeContext {
  public readonly console = globalThis.console;
  /** yukigo keeps no wollok-ts frames: natives that read the stack see an empty one. */
  public readonly frameStack: never[] = [];

  /** Lets natives find a method of a stdlib class (e.g. `Collection.contains`) to `invoke` it. */
  public readonly environment = {
    getNodeByFQN: (fqn: string) => ({
      lookupMethod: (selector: string): MethodReference => ({
        className: simpleName(fqn),
        selector,
      }),
    }),
  };

  constructor(private readonly ctx: RuntimeContext) {}

  /** Runs a method found through `environment` on `receiver`, whatever its own class. */
  public *invoke(
    method: MethodReference,
    receiver: unknown,
    ...args: unknown[]
  ): Generator<ExecutionCommand, WollokView, YuValue> {
    const holder = asClass(this.ctx.globalEnv().head.get(method.className));
    const command =
      holder &&
      this.ctx.objRuntime.invokeIn(
        holder,
        this.toYukigo(receiver),
        method.selector,
        args.map((arg) => this.toYukigo(arg)),
      );
    if (command === undefined) {
      throw new Error(
        `[WollokNativeBridge] ${method.className} has no method '${method.selector}'.`,
      );
    }
    const result = yield command;
    return viewOf(result, this.ctx);
  }

  // reify, list and instantiate never yield: they are generators only because
  // natives call them with `yield*`, as wollok-ts' Evaluation defines them.
  // eslint-disable-next-line require-yield
  public *reify(value: unknown): Generator<never, WollokView> {
    return viewOf(this.toYukigo(value), this.ctx);
  }

  // eslint-disable-next-line require-yield
  public *list(...items: unknown[]): Generator<never, WollokView> {
    const values = items.map((item) => this.toYukigo(item));
    return viewOf(new YuArray(values), this.ctx);
  }

  /** A set of items that are already distinct, as the upstream `Set.filter` builds one. */
  public *set(...items: unknown[]): Generator<never, WollokView> {
    const values = items.map((item) => this.toYukigo(item));
    return viewOf(new YuSet(values), this.ctx);
  }

  // eslint-disable-next-line require-yield
  public *instantiate(
    module: string | { fullyQualifiedName: string },
    fields: Record<string, unknown> = {},
  ): Generator<never, WollokView> {
    const fqn = typeof module === "string" ? module : module.fullyQualifiedName;
    const className = simpleName(fqn);
    const classDef = asClass(this.ctx.globalEnv().head.get(className));
    if (classDef === undefined) {
      throw new Error(`[WollokNativeBridge] Class '${className}' not found.`);
    }
    const instance = classDef.instantiate(className);
    for (const [field, value] of Object.entries(fields)) {
      instance.setField(field, this.toYukigo(value));
    }
    return viewOf(instance, this.ctx);
  }

  public *send(
    selector: string,
    receiver: unknown,
    ...args: unknown[]
  ): Generator<ExecutionCommand, WollokView, YuValue> {
    const result = yield this.ctx.objRuntime.dispatch(
      this.toYukigo(receiver),
      selector,
      args.map((arg) => this.toYukigo(arg)),
    );
    return viewOf(result, this.ctx);
  }

  public toYukigo(value: unknown): YuValue {
    const raw = unwrap(value);
    if (isYukigoValue(raw)) {
      return raw;
    }
    if (raw === null || raw === undefined) {
      return this.ctx.funcRuntime.unit();
    }
    const create = FROM_JAVASCRIPT[typeof raw];
    if (create === undefined) {
      throw new Error(
        `[WollokNativeBridge] Cannot turn a ${typeof raw} into a yukigo value.`,
      );
    }
    return create(raw);
  }
}

const isCommand = (value: unknown): value is ExecutionCommand =>
  typeof value === "object" &&
  value !== null &&
  typeof (value as ExecutionCommand).execute === "function";

/**
 * Adapts each native to a yukigo native provider, keyed `Class.method` as
 * yukigo looks native methods up.
 */
export function buildWollokNativeProviders(
  specs: NativeSpecs,
): Map<string, NativeExtension> {
  const providers = new Map<string, NativeExtension>();

  for (const [className, methods] of Object.entries(specs)) {
    for (const [methodName, native] of Object.entries(methods)) {
      providers.set(`${className}.${methodName}`, (self, args, ctx) => {
        const context = new NativeContext(ctx);
        const run = native.call(
          context,
          viewOf(self, ctx),
          ...args.map((arg) => viewOf(arg, ctx)),
        );

        // Natives yield yukigo commands (through `send`); resume them with
        // the command's result until they return.
        const resume = (input?: unknown): ExecutionCommand => {
          let step: IteratorResult<unknown>;
          try {
            step = run.next(input);
          } catch (failure) {
            return nativeFailure(`${className}.${methodName}`, failure);
          }
          if (step.done === true) {
            // A native that answers nothing answers nil, as yukigo methods do.
            return new StepCommand(
              step.value === undefined
                ? YuNil.getInstance()
                : context.toYukigo(step.value),
            );
          }
          if (isCommand(step.value)) {
            return new BindCommand(step.value, (result) => resume(result));
          }
          return resume(step.value);
        };
        return resume();
      });
    }
  }

  return providers;
}
