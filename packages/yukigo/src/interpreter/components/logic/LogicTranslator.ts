import type {
  Expression,
  Variable,
  ListPrimitive,
  ConsExpression,
  LogicVariable,
  FunctorExpression,
  Pattern,
  LiteralPattern,
  VariablePattern,
  ListPattern,
  TuplePattern,
  FunctorPattern,
  WildcardPattern,
  ConstructorPattern,
  ASTNode,
  PatternVisitor,
  Visitor,
  TypePattern,
  AsPattern,
  UnionPattern,
  ApplicationPattern,
} from "yukigo-ast";
import { AtomPrimitive, ConsPattern, isPattern, NumberPrimitive } from "yukigo-ast";
import { literalNumber } from "../values/numbers.js";
import {
  VariableTerm,
  ConstantTerm,
  ListTerm,
  ConsTerm,
  CompoundTerm,
} from "./LogicTerm.js";
import { error, raise } from "../../utils.js";
import { InterpreterError } from "../../errors.js";
import type { RuntimeContext } from "../RuntimeContext.js";
import {
  type ExecutionCommand,
  StepCommand,
  BindCommand,
} from "../kernel/commands.js";
import type { YuValue } from "../../primitives/YuValue.js";
import {
  YuNumber,
  YuString,
  YuBoolean,
  YuNil,
  YuAtom,
  isLogicTerm,
  isRuntimeObject,
  type LogicTerm,
  type Substitution,
} from "../../primitives/index.js";
import type { Evaluator } from "../evaluators/BaseEvaluator.js";

type RuntimeLiteral = YuNumber | YuString | YuBoolean | YuNil;

const resolveLiteral = (
  raw: string | number | boolean | null | undefined,
): RuntimeLiteral => {
  if (typeof raw === "number") {
    return new YuNumber(raw);
  }
  if (typeof raw === "string") {
    return new YuString(raw);
  }
  if (typeof raw === "boolean") {
    return new YuBoolean(raw);
  }
  return YuNil.getInstance();
};

/**
 * Sync visitor to convert Patterns to LogicTerms.
 */
class PatternToTermVisitor implements PatternVisitor<LogicTerm> {
  constructor(
    private readonly translator: LogicTranslator,
    private readonly scope?: Map<string, VariableTerm>,
  ) {}

  visitVariablePattern(node: VariablePattern): LogicTerm {
    const name = node.name.value;
    if (this.scope != null) {
      let term = this.scope.get(name);
      if (term == null) {
        term = this.translator.newVariable(name);
        this.scope.set(name, term);
      }
      return term;
    }
    return this.translator.newVariable(name);
  }
  visitLiteralPattern(node: LiteralPattern): LogicTerm {
    if (node.name instanceof AtomPrimitive) {
      return new ConstantTerm(new YuAtom(node.name.value));
    }
    const raw = node.name.value;
    const wrapped = node.name instanceof NumberPrimitive ? this.translator.number(node.name) : resolveLiteral(raw);

    return new ConstantTerm(wrapped);
  }
  visitListPattern(node: ListPattern): LogicTerm {
    return new ListTerm(node.elements.map((el) => el.accept(this)));
  }
  visitTuplePattern(node: TuplePattern): LogicTerm {
    return new ListTerm(node.elements.map((el) => el.accept(this)));
  }
  visitConsPattern(node: ConsPattern): LogicTerm {
    let curr: Pattern = node;
    const lefts: Pattern[] = [];
    while (curr instanceof ConsPattern) {
      lefts.push(curr.left);
      curr = curr.right;
    }
    let result = curr.accept(this);
    for (let i = lefts.length - 1; i >= 0; i--) {
      result = new ConsTerm(lefts[i].accept(this), result);
    }
    return result;
  }
  /**
   * Each `_` is a fresh variable of its own, kept out of the scope: it can be
   * bound once, like any variable, but never shares a value with another `_`.
   */
  visitWildcardPattern(_node: WildcardPattern): LogicTerm {
    return this.translator.newVariable("_");
  }
  visitFunctorPattern(node: FunctorPattern): LogicTerm {
    return new CompoundTerm(
      node.identifier.value,
      node.args.map((a) => a.accept(this)),
    );
  }
  visitConstructorPattern(node: ConstructorPattern): LogicTerm {
    return new CompoundTerm(
      node.identifier.value,
      node.args.map((a) => a.accept(this)),
    );
  }
  visitAsPattern(node: AsPattern): LogicTerm {
    return node.right.accept(this);
  }
  visitUnionPattern(node: UnionPattern): LogicTerm {
    throw new InterpreterError(
      "Logic",
      "UnionPattern not supported in logic engine yet",
    );
  }
  visitTypePattern(_: TypePattern): LogicTerm {
    throw new InterpreterError(
      "Logic",
      "TypePattern not supported in logic engine yet",
    );
  }
  visitRestPattern(): LogicTerm {
    throw new InterpreterError("Logic", "RestPattern is not a logic term");
  }
  visitDefaultPattern(): LogicTerm {
    throw new InterpreterError("Logic", "DefaultPattern is not a logic term");
  }
  visitApplicationPattern(node: ApplicationPattern): LogicTerm {
    return new CompoundTerm(
      node.identifier.value,
      node.args.map((arg) => arg.accept(this)),
    );
  }

  public fallback(node: ASTNode): LogicTerm {
    throw new InterpreterError(
      "Logic",
      `Pattern ${node.constructor.name} translation not implemented`,
    );
  }
}

/**
 * Kernel-based visitor to convert Expressions to LogicTerms.
 */
class ExpressionToTermVisitor implements Visitor<ExecutionCommand> {
  constructor(
    private translator: LogicTranslator,
    private evaluator: Evaluator,
    private ctx: RuntimeContext,
    private scope?: Map<string, VariableTerm>,
  ) {}

  visitListPrimitive(node: ListPrimitive): ExecutionCommand {
    const terms: LogicTerm[] = [];
    const next = (index: number): ExecutionCommand => {
      if (index >= node.value.length) {
        return new StepCommand(new ListTerm(terms));
      }

      return new BindCommand(
        this.translator.expressionToTerm(
          node.value[index],
          this.scope,
        ),
        (t) => {
          if (!isLogicTerm(t)) {
            return raise(
              error(
                "ExpressionToTermVisitor",
                "expected LogicTerm in visitListPrimitive",
              ),
            );
          }
          terms.push(t);
          return next(index + 1);
        },
      );
    };
    return next(0);
  }

  visitConsExpr(node: ConsExpression): ExecutionCommand {
    return new BindCommand(
      this.translator.expressionToTerm(node.head, this.scope),
      (head) => {
        if (!isLogicTerm(head)) {
          return raise(
            error(
              "ExpressionToTermVisitor",
              "expected LogicTerm in visitConsExpr",
            ),
          );
        }

        return new BindCommand(
          this.translator.expressionToTerm(node.tail, this.scope),
          (tail) => {
            if (!isLogicTerm(tail))
              return raise(
                error(
                  "ExpressionToTermVisitor",
                  "expected LogicTerm in visitConsExpr",
                ),
              );
            return new StepCommand(new ConsTerm(head, tail));
          },
        );
      },
    );
  }

  visitVariable(node: Variable): ExecutionCommand {
    const name = node.identifier.value;
    if (this.ctx.isDefined(name)) {
      return new BindCommand(this.evaluator.evaluate(node), (val) => {
        return new StepCommand(this.translator.primitiveToTerm(val));
      });
    }
    if (this.scope) {
      let term = this.scope.get(name);
      if (!term) {
        term = this.translator.newVariable(name);
        this.scope.set(name, term);
      }
      return new StepCommand(term);
    }
    return new StepCommand(
      this.translator.newVariable(name),
    );
  }

  /** A logic variable is this activation's variable of that name. */
  visitLogicVariable(node: LogicVariable): ExecutionCommand {
    return new StepCommand(this.translator.variableNamed(node.identifier.value, this.scope));
  }

  visitAtomPrimitive(node: AtomPrimitive): ExecutionCommand {
    return new StepCommand(new ConstantTerm(new YuAtom(node.value)));
  }

  /** `f(a, X)` in a term position: the compound term, its arguments terms too. */
  visitFunctorExpression(node: FunctorExpression): ExecutionCommand {
    const args: LogicTerm[] = [];
    const next = (index: number): ExecutionCommand => {
      if (index >= node.args.length) {
        return new StepCommand(new CompoundTerm(node.identifier.value, args));
      }
      return new BindCommand(this.translator.expressionToTerm(node.args[index], this.scope), (term) => {
        if (!isLogicTerm(term)) {
          return raise(error("ExpressionToTermVisitor", "expected LogicTerm in visitFunctorExpression"));
        }
        args.push(term);
        return next(index + 1);
      });
    };
    return next(0);
  }

  public fallback(node: ASTNode): ExecutionCommand {
    if (isPattern(node)) {
      return new StepCommand(this.translator.patternToTerm(node, this.scope));
    }
    return new BindCommand(
      this.evaluator.evaluate(node as Expression),
      (val) => {
        return new StepCommand(this.translator.primitiveToTerm(val));
      },
    );
  }
}

export class LogicTranslator {
  constructor(
    private evaluator: Evaluator,
    private ctx: RuntimeContext,
  ) {}

  public getNextId(name: string): number {
    const id = ++this.ctx.logicState!.variableCounter;
    this.ctx.logicState!.idToName.set(id, name);
    return id;
  }

  /** A number literal of the language's numeric types. */
  public number(node: NumberPrimitive): YuNumber {
    return literalNumber(node, this.ctx);
  }

  /** A fresh variable named `name`, with the language's occurs check policy. */
  public newVariable(name: string): VariableTerm {
    return new VariableTerm(this.getNextId(name), name, this.ctx.config.logic?.occursCheck ?? true);
  }

  /** The variable named `name` in `scope`, created there on first use; a fresh one with no scope. */
  public variableNamed(name: string, scope?: Map<string, VariableTerm>): VariableTerm {
    const existing = scope?.get(name);
    if (existing !== undefined) {
      return existing;
    }
    const term = this.newVariable(name);
    scope?.set(name, term);
    return term;
  }

  public getName(id: number): string | undefined {
    return this.ctx.logicState!.idToName.get(id);
  }

  /**
   * Translates a Pattern (AST) into a LogicTerm (Runtime).
   */
  public patternToTerm(
    pat: Pattern,
    scope?: Map<string, VariableTerm>,
  ): LogicTerm {
    const visitor = new PatternToTermVisitor(this, scope);
    return pat.accept(visitor);
  }

  /**
   * Converts a PrimitiveValue to a LogicTerm.
   */
  public primitiveToTerm(val: YuValue): LogicTerm {
    if (
      val.asNumeric ||
      val.asSummable instanceof YuString ||
      val.asLogic ||
      val instanceof YuNil ||
      val instanceof YuAtom
    ) {
      return new ConstantTerm(val as any);
    }
    const seq = val.asSequence;
    if (seq) {
      return new ListTerm([...seq].map((v) => this.primitiveToTerm(v)));
    }
    if (isRuntimeObject(val)) {
      const args: LogicTerm[] = [];
      for (const [_, fieldVal] of val.fields) {
        args.push(this.primitiveToTerm(fieldVal));
      }
      return new CompoundTerm(val.className || val.identifier, args);
    }
    if (isLogicTerm(val)) return val;

    throw new InterpreterError(
      "primitiveToTerm",
      `Cannot convert value ${val} to Logic Term`,
    );
  }

  /**
   * Evaluates an expression and returns its LogicTerm representation via the Kernel.
   */
  public expressionToTerm(
    expr: Expression,
    scope?: Map<string, VariableTerm>,
  ): ExecutionCommand {
    const visitor = new ExpressionToTermVisitor(
      this,
      this.evaluator,
      this.ctx,
      scope,
    );
    return expr.accept(visitor);
  }

  /**
   * Instantiates an expression as a logic term, resolving logic variables.
   */
  public instantiateExpressionAsTerm(
    expr: Expression,
    substs: Substitution,
    scope?: Map<string, VariableTerm>,
  ): ExecutionCommand {
    return new BindCommand(this.expressionToTerm(expr, scope), (term) => {
      if (!isLogicTerm(term))
        return raise(
          error(
            "instantiateExpressionAsTerm",
            "expected LogicTerm in visitConsExpression",
          ),
        );
      return new StepCommand(term.instantiate(substs));
    });
  }
}
