import {
  AtomPrimitive,
  BooleanPrimitive,
  CharPrimitive,
  ListPrimitive,
  NilPrimitive,
  NumberPrimitive,
  PrimitiveVisitor,
  StringPrimitive,
  SymbolPrimitive,
} from "yukigo-ast";
import {
  BindCommand,
  ExecutionCommand,
  StepCommand,
} from "../kernel/commands.js";
import { Constructor, EvaluatorBase } from "./BaseEvaluator.js";
import { stringLiteral } from "../strings.js";
import { literalNumber } from "../values/numbers.js";
import {
  YuArray,
  YuAtom,
  YuBoolean,
  YuNil,
  YuChar,
  YuValue,
} from "../../primitives/index.js";

export function PrimitiveEvaluator<TBase extends Constructor<EvaluatorBase>>(
  Base: TBase,
) {
  return class extends Base implements PrimitiveVisitor<ExecutionCommand> {
    visitStringPrimitive(node: StringPrimitive): ExecutionCommand {
      return new StepCommand(stringLiteral(this.context, node.value));
    }
    visitListPrimitive(node: ListPrimitive): ExecutionCommand {
      if (node.value.length === 0) return new StepCommand(new YuArray([]));

      const results: YuValue[] = [];
      const evaluateNext = (index: number): ExecutionCommand => {
        if (index >= node.value.length)
          return new StepCommand(new YuArray(results));

        return new BindCommand(this.evaluate(node.value[index]), (val) => {
          results.push(val);
          return evaluateNext(index + 1);
        });
      };

      return evaluateNext(0);
    }
    visitNilPrimitive(node: NilPrimitive): ExecutionCommand {
      return new StepCommand(YuNil.getInstance());
    }
    visitSymbolPrimitive(node: SymbolPrimitive): ExecutionCommand {
      return new StepCommand(this.context.lookup(node.value));
    }
    visitAtomPrimitive(node: AtomPrimitive): ExecutionCommand {
      return new StepCommand(new YuAtom(node.value));
    }
    visitCharPrimitive(node: CharPrimitive): ExecutionCommand {
      return new StepCommand(new YuChar(node.value));
    }
    /** A literal of the type it names, else of the language's integer or real literal type (values.md §3.1). */
    visitNumberPrimitive(node: NumberPrimitive): ExecutionCommand {
      return new StepCommand(literalNumber(node, this.context));
    }

    visitBooleanPrimitive(node: BooleanPrimitive): ExecutionCommand {
      return new StepCommand(new YuBoolean(node.value));
    }
  };
}
