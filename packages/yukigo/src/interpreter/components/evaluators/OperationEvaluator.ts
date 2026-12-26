import { truthOf } from "../values/truthiness.js";
import {
  ArithmeticBinaryOperation,
  ArithmeticUnaryOperation,
  AssignOperation,
  BinaryOperation,
  BitwiseBinaryOperation,
  BitwiseUnaryOperation,
  ComparisonOperation,
  ListBinaryOperation,
  ListUnaryOperation,
  LogicalBinaryOperation,
  LogicalUnaryOperation,
  type Expression,
  OperationVisitor,
  StringOperation,
  SymbolPrimitive,
  UnaryOperation,
  UnifyOperation,
  FieldAccess,
} from "yukigo-ast";
import {
  BindCommand,
  EvalCommand,
  ExecutionCommand,
  FailCommand,
  RaiseCommand,
  StepCommand,
} from "../kernel/commands.js";
import { Constructor, EvaluatorBase } from "./BaseEvaluator.js";
import {
  ArithmeticBinaryTable,
  ArithmeticUnaryTable,
  BinaryTable,
  BitwiseBinaryTable,
  booleanBits,
  BitwiseUnaryTable,
  ComparisonOperationTable,
  ListBinaryTable,
  ListUnaryTable,
  LogicalBinaryTable,
  LogicalUnaryTable,
  UnaryTable,
} from "../Operations.js";
import { InterpreterError } from "../../errors.js";
import { YuSequence } from "../../primitives/capabilities.js";
import {
  LazyList,
  YuBoolean,
  YuData,
  YuString,
  YuValue,
} from "../../primitives/index.js";
import { YukigoKernel } from "../kernel/index.js";
import { EqualityComparer } from "../EqualityComparer.js";
import { assign } from "./assignment.js";
import { concatText, plusAcrossKinds } from "../values/crossKind.js";
import { adopt } from "../values/numbers.js";
import {
  boolean,
  compareResult,
  error,
  isTrue,
  raise,
} from "../../utils.js";
import type { RuntimeContext } from "../RuntimeContext.js";
import { getLogicEngine } from "./utils.js";

/** What each ordering operator requires of a comparison's result. */
const ORDER_TESTS: Readonly<Partial<Record<string, (order: number) => boolean>>> = {
  LessThan: (order) => order < 0,
  LessOrEqualThan: (order) => order <= 0,
  GreaterThan: (order) => order > 0,
  GreaterOrEqualThan: (order) => order >= 0,
};

/** Whether `Same` on two values compares string references: both are strings and the language asks for it. */
const comparesReferences = (left: YuValue, right: YuValue, ctx: RuntimeContext): boolean =>
  ctx.config.values?.stringIdentity === "reference" && left instanceof YuString && right instanceof YuString;

/** `Same` and `NotSame` on two strings, when the language compares strings by reference. */
const stringReference = (
  operator: string,
  left: YuValue,
  right: YuValue,
  ctx: RuntimeContext,
): ExecutionCommand | undefined =>
  (operator === "Same" || operator === "NotSame") && comparesReferences(left, right, ctx)
    ? boolean((left === right) === (operator === "Same"))
    : undefined;

/**
 * What decides a comparison before the values' own rules: an object's
 * redefined operator, the order of data values, string references, or the
 * logic-only operators.
 */
const comparisonOverride = (
  operator: string,
  left: YuValue,
  right: YuValue,
  ctx: RuntimeContext,
): ExecutionCommand | undefined =>
  ctx.objRuntime.sendOperatorMessage(operator, left, right) ??
  dataOrder(operator, left, right, ctx) ??
  stringReference(operator, left, right, ctx) ??
  termsOnly(operator);

/** `Similar` and `NotSimilar` compare logic terms, which only a logic constraint has: on values, an error. */
const termsOnly = (operator: string): ExecutionCommand | undefined =>
  operator === "Similar" || operator === "NotSimilar"
    ? raise(error("ComparisonOperation", `${operator} compares logic terms only`))
    : undefined;

/** An ordering operator on two data values: by constructor, then fields. */
const dataOrder = (
  operator: string,
  left: YuValue,
  right: YuValue,
  ctx: RuntimeContext,
): ExecutionCommand | undefined => {
  const test = ORDER_TESTS[operator];
  if (test === undefined || !(left instanceof YuData) || !(right instanceof YuData)) {
    return undefined;
  }
  return compareResult(EqualityComparer.order(left, right, ctx), test);
};

/** Evaluates and forces both operands of a binary operation, then continues with them. */
const operands = (
  evaluator: EvaluatorBase,
  node: BinaryOperation,
  then: (left: YuValue, right: YuValue) => ExecutionCommand,
): ExecutionCommand =>
  new BindCommand(evaluator.evaluate(node.left), (rawLeft) =>
    new BindCommand(evaluator.context.forceValue(rawLeft), (left) =>
      new BindCommand(evaluator.evaluate(node.right), (rawRight) =>
        new BindCommand(evaluator.context.forceValue(rawRight), (right) => then(left, right)),
      ),
    ),
  );

/** A rule that decides a pair of operands before the table, or leaves it to the table (undefined). */
type Override = (left: YuValue, right: YuValue, ctx: RuntimeContext) => ExecutionCommand | undefined;

/** How a family of binary operators evaluates: its table, the operands it accepts, and an optional rule first. */
interface BinarySpec<T extends YuValue> {
  table: BinaryTable<T>;
  accepts(a: YuValue, b: YuValue): boolean;
  name: string;
  override?: Override;
}

const applyTable = <T extends YuValue>(
  spec: BinarySpec<T>,
  operator: string,
  left: YuValue,
  right: YuValue,
): ExecutionCommand => {
  const fn = spec.table[operator];
  if (!fn) {
    return new FailCommand(new InterpreterError(spec.name, `Unknown op: ${operator}`));
  }
  try {
    return fn(left as T, right as T);
  } catch (e) {
    return new FailCommand(e as Error);
  }
};

/** Operands the core's table refuses: the language's method for the operator on a primitive, else a type mismatch. */
const unaccepted = (evaluator: EvaluatorBase, node: BinaryOperation, name: string, [left, right]: [YuValue, YuValue]): ExecutionCommand =>
  evaluator.context.objRuntime.sendPrimitiveOperator(node.operator, left, right) ??
  new FailCommand(new InterpreterError(name, `Type mismatch: ${left.getType()}, ${right.getType()}`));

const processBinary = <T extends YuValue>(
  evaluator: EvaluatorBase,
  node: BinaryOperation,
  spec: BinarySpec<T>,
): ExecutionCommand =>
  operands(evaluator, node, (left, right) => {
    const decided =
      evaluator.context.objRuntime.sendOperatorMessage(node.operator, left, right) ??
      spec.override?.(left, right, evaluator.context);
    if (decided !== undefined) {
      return decided;
    }
    if (!spec.accepts(left, right)) {
      return unaccepted(evaluator, node, spec.name, [left, right]);
    }
    return applyTable(spec, node.operator, left, right);
  });

/** A value as a boolean: itself, or what `values.truthy` reads it as (C11). */
const asCondition = (value: YuValue, ctx: EvaluatorBase["context"]): YuValue | undefined => {
  if (value instanceof YuBoolean) {
    return value;
  }
  const truth = truthOf(value, ctx);
  return truth === undefined ? undefined : new YuBoolean(truth);
};

/** `And`'s and `Or`'s right side: a boolean once `values.truthy` reads it, else the value as it is. */
const evaluateCondition = (evaluator: EvaluatorBase, node: Expression): ExecutionCommand => {
  if (evaluator.context.config.values?.truthy === undefined) {
    return evaluator.evaluate(node);
  }
  return new BindCommand(evaluator.evaluate(node), (value) => new StepCommand(asCondition(value, evaluator.context) ?? value));
};

const processUnary = <T extends YuValue>(
  evaluator: EvaluatorBase,
  node: UnaryOperation,
  table: UnaryTable<T>,
  typeGuard: (a: YuValue) => boolean,
  contextName: string,
): ExecutionCommand => {
  return new BindCommand(evaluator.evaluate(node.operand), (rawOperand) => {
    return new BindCommand(
      evaluator.context.forceValue(rawOperand),
      (operand) => {
        if (!typeGuard(operand))
          return new FailCommand(
            new InterpreterError(
              contextName,
              `Type mismatch: ${operand.getType()}`,
            ),
          );

        const fn = table[node.operator];
        if (!fn)
          return new FailCommand(
            new InterpreterError(contextName, `Unknown op: ${node.operator}`),
          );

        try {
          return fn(operand as T);
        } catch (e) {
          return new FailCommand(e as Error);
        }
      },
    );
  });
};

export function OperationEvaluator<TBase extends Constructor<EvaluatorBase>>(
  Base: TBase,
) {
  return class extends Base implements OperationVisitor<ExecutionCommand> {
    visitArithmeticUnaryOperation(
      node: ArithmeticUnaryOperation,
    ): ExecutionCommand {
      return processUnary(
        this,
        node,
        ArithmeticUnaryTable,
        (a) => !!a.asNumeric,
        "ArithmeticUnaryOperation",
      );
    }

    visitListUnaryOperation(node: ListUnaryOperation): ExecutionCommand {
      return new BindCommand(this.evaluate(node.operand), (rawOperand) => {
        return new BindCommand(
          this.context.forceValue(rawOperand),
          (operand) => {
            if (!operand.asSequence)
              return new FailCommand(
                new InterpreterError(
                  "ListUnaryOperation",
                  `Expected Sequence but got ${operand.getType()}`,
                ),
              );

            return new BindCommand(
              this.context.lazyRuntime.realizeList(operand),
              (arr) => {
                const seq = arr.asSequence;
                if (!seq)
                  return new RaiseCommand(
                    new InterpreterError(
                      `[${node.operator}]`,
                      `Expected ${arr} to be a YuSequence.`,
                    ),
                  );
                const fn = ListUnaryTable[node.operator];
                if (!fn)
                  return new FailCommand(
                    new InterpreterError(
                      "ListUnaryOperation",
                      `Unknown operator: ${node.operator}`,
                    ),
                  );
                // A size or a maximum is a number of the language.
                return new BindCommand(fn(seq), (result) => new StepCommand(adopt(result, this.context)));
              },
            );
          },
        );
      });
    }
    visitListBinaryOperation(node: ListBinaryOperation): ExecutionCommand {
      if (node.operator === "Concat") {
        const capturedCtx = this.context.clone();
        return new BindCommand(this.evaluate(node.left), (rawLeft) => {
          return new BindCommand(this.context.forceValue(rawLeft), (left) => {
            const seqL = left.asSequence as YuSequence;
            if (!seqL)
              return new RaiseCommand(
                new InterpreterError(
                  "ListBinaryOperation",
                  "Invalid left operand for lazy Concat",
                ),
              );

            if (this.context.config.lazyLoading) {
              const lazyRight = new LazyList(
                () => {
                  if (!capturedCtx.evaluatorFactory)
                    return new RaiseCommand(
                      new InterpreterError(
                        "ListBinaryOperation",
                        "EvaluatorFactory not initialized in RuntimeContext",
                      ),
                    );
                  const subEvaluator =
                    capturedCtx.evaluatorFactory(capturedCtx);
                  const subKernel = new YukigoKernel(subEvaluator);
                  const rawRight = subKernel.run(new EvalCommand(node.right));
                  const right = subKernel.run(capturedCtx.forceValue(rawRight));
                  const seqR = right.asSequence as YuSequence;
                  if (!seqR)
                    return new RaiseCommand(
                      new InterpreterError(
                        "ListBinaryOperation",
                        "Invalid right operand for lazy Concat",
                      ),
                    );
                  return seqR.step();
                },
                "LazyRight",
                capturedCtx,
              );
              return this.context.lazyRuntime.evaluateConcat(seqL, lazyRight);
            }

            return new BindCommand(this.evaluate(node.right), (rawRight) => {
              return new BindCommand(
                this.context.forceValue(rawRight),
                (right) => {
                  const seqR = right.asSequence as YuSequence;
                  if (!seqR)
                    return new RaiseCommand(
                      new InterpreterError(
                        "ListBinaryOperation",
                        "Invalid right operand for lazy Concat",
                      ),
                    );
                  return seqL.concat(seqR);
                },
              );
            });
          });
        });
      }

      return processBinary(this, node, {
        table: ListBinaryTable,
        accepts: (a, b) => !!a.asSequence && !!b.asSequence,
        name: "ListBinaryOperation",
      });
    }
    visitComparisonOperation(node: ComparisonOperation): ExecutionCommand {
      return new BindCommand(this.evaluate(node.left), (rawLeft) => {
        return new BindCommand(this.context.forceValue(rawLeft), (left) => {
          return new BindCommand(this.evaluate(node.right), (rawRight) => {
            return new BindCommand(
              this.context.forceValue(rawRight),
              (right) => {
                const message = comparisonOverride(node.operator, left, right, this.context);
                if (message !== undefined) {
              return message;
            }

                if (node.operator === "Equal" || node.operator === "NotEqual") {
                  return new BindCommand(
                    EqualityComparer.compare(left, right, this.context),
                    (eq) => {
                      const isEq = isTrue(eq);
                      return new StepCommand(
                        new YuBoolean(node.operator === "Equal" ? isEq : !isEq),
                      );
                    },
                  );
                }

                if (!ComparisonOperationTable[node.operator]) {
                  return new FailCommand(
                    new InterpreterError(
                      "ComparisonOperation",
                      `Unknown op: ${node.operator}`,
                    ),
                  );
                }
                try {
                  return ComparisonOperationTable[node.operator](
                    left as any,
                    right as any,
                  );
                } catch (error) {
                  return new FailCommand(
                    new InterpreterError(
                      "ComparisonOperation",
                      (error as Error).message,
                    ),
                  );
                }
              },
            );
          });
        });
      });
    }
    visitLogicalBinaryOperation(
      node: LogicalBinaryOperation,
    ): ExecutionCommand {
      return new BindCommand(this.evaluate(node.left), (left) => {
        const logicValue = asCondition(left, this.context)?.asLogic;
        if (!logicValue)
          return new FailCommand(
            new InterpreterError(
              "LogicalBinaryOperation",
              `Expected left side to be boolean and got: ${left}`,
            ),
          );

        if (this.context.config.lazyLoading) {
          if (node.operator === "And") {
            const val = logicValue.toJSON();
            if (val === false) return boolean(false);
          }
          if (node.operator === "Or") {
            const val = logicValue.toJSON();
            if (val === true) return boolean(true);
          }
        }

        const fn = LogicalBinaryTable[node.operator];
        if (!fn)
          return new FailCommand(
            new InterpreterError(
              "LogicalBinaryOperation",
              `Unknown operator '${node.operator}'`,
            ),
          );

        return fn(logicValue, () => evaluateCondition(this, node.right));
      });
    }
    visitLogicalUnaryOperation(node: LogicalUnaryOperation): ExecutionCommand {
      if (this.context.config.values?.truthy !== undefined) {
        return new BindCommand(this.evaluate(node.operand), (raw) =>
          new BindCommand(this.context.forceValue(raw), (operand) => {
            const truth = truthOf(operand, this.context);
            return truth === undefined
              ? new FailCommand(new InterpreterError("LogicalUnaryOperation", `Type mismatch: ${operand.getType()}`))
              : new StepCommand(new YuBoolean(!truth));
          }));
      }
      return processUnary(
        this,
        node,
        LogicalUnaryTable,
        (a) => !!a.asLogic,
        "LogicalUnaryOperation",
      );
    }
    visitBitwiseBinaryOperation(
      node: BitwiseBinaryOperation,
    ): ExecutionCommand {
      return processBinary(this, node, {
        table: BitwiseBinaryTable,
        accepts: (a, b) => !!a.asNumeric && !!b.asNumeric,
        name: "BitwiseBinaryOperation",
        override: (left, right) => booleanBits(node.operator, left, right),
      });
    }
    visitBitwiseUnaryOperation(node: BitwiseUnaryOperation): ExecutionCommand {
      return processUnary(
        this,
        node,
        BitwiseUnaryTable,
        (a) => !!a.asNumeric,
        "BitwiseUnaryOperation",
      );
    }
    visitStringOperation(node: StringOperation): ExecutionCommand {
      return operands(this, node, (left, right) =>
        this.context.objRuntime.sendOperatorMessage(node.operator, left, right) ??
        concatText(left, right, this.context),
      );
    }
    visitUnifyOperation(node: UnifyOperation): ExecutionCommand {
      return getLogicEngine(this, this.context).unifyExpr(
        node.left,
        node.right,
      );
    }
    /** An assignment used as an expression: the same as `Assignment`, answering the value. */
    visitAssignOperation(node: AssignOperation): ExecutionCommand {
      if (node.left instanceof FieldAccess) {
        const { receiver, name } = node.left;
        return new BindCommand(this.evaluate(receiver), (target) =>
          new BindCommand(this.evaluate(node.right), (value) =>
            this.context.objRuntime.writeField(target, name.value, value),
          ),
        );
      }
      if (!(node.left instanceof SymbolPrimitive)) {
        return raise(error("Assignment", "Left side must be a SymbolPrimitive"));
      }
      return assign(this.context, node.left.value, this.evaluate(node.right));
    }
    visitArithmeticBinaryOperation(node: ArithmeticBinaryOperation) {
      const isPlus = node.operator === "Plus";
      const summablePair = (a: YuValue, b: YuValue) =>
        !!a.asSummable && !!b.asSummable;
      const numericPair = (a: YuValue, b: YuValue) =>
        !!a.asNumeric && !!b.asNumeric;

      return processBinary(this, node, {
        table: ArithmeticBinaryTable,
        accepts: isPlus ? summablePair : numericPair,
        name: "ArithmeticBinaryOperation",
        // `+` with a string on one side follows `values.stringPlus` (C3).
        override: isPlus ? plusAcrossKinds : undefined,
      });
    }
  };
}
