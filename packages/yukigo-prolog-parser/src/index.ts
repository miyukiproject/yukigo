import { AST, Expression, Rule, YukigoParser } from "yukigo-ast";
import { lowerTests } from "./plunit.js";
import nearley from "nearley";
import grammar from "./parser/grammar.cjs";
import type { Token } from "moo";
import { stdCode } from "./std.js";
import { nativeRules } from "./natives.js";

interface NearleyError {
  token?: any;
  offset?: number;
  [key: string]: any;
}

class UnexpectedToken extends Error {
  constructor(token: Token) {
    super(
      `Parser: Unexpected '${token.type}' token '${token.value}' at line ${token.line} col ${token.col}.`
    );
  }
}
class AmbiguityError extends Error {
  constructor(amountAST: number) {
    super(
      `Parser: Too much ambiguity. ${amountAST} ASTs parsed. Output not generated.`
    );
  }
}

export class YukigoPrologParser implements YukigoParser {
  public errors: string[] = [];
  private std?: AST;

  /** The user's code only. The std is the language's prelude, see `prelude`. */
  public parse(code: string): AST {
    const result: AST = this.feedParser(code);
    return groupRuleDeclarations(lowerTests(result));
  }

  /** The std library, parsed on first use. */
  public get prelude(): AST {
    this.std ??= [...nativeRules(), ...groupRuleDeclarations(this.feedParser(stdCode))];
    return this.std;
  }
  public parseExpression(code: string): Expression {
    const expr = this.feedParser(code)[0];
    return expr;
  }
  private feedParser(code: string): any {
    const parser = new nearley.Parser(
      nearley.Grammar.fromCompiled(grammar as any)
    );
    try {
      parser.feed(code);
      parser.finish();
    } catch (e: unknown) {
      const error = e as NearleyError; // Assert the shape
      if (error.token) {
        throw new UnexpectedToken(error.token);
      }
      throw error;
    }
    const { results } = parser;
    if (results.length > 1) throw new AmbiguityError(results.length);
    if (results.length == 0) return [];
    return results[0];
  }
}

/**
 * Merges consecutive rules of one predicate, its name and arity, into a single
 * `Rule`. Every node stays where it was written, so the clauses keep Prolog's
 * search order.
 */
export function groupRuleDeclarations(ast: AST): AST {
  const grouped: AST = [];
  for (const node of ast) {
    const previous = grouped.at(-1);
    if (node instanceof Rule && previous instanceof Rule && samePredicate(previous, node)) {
      grouped[grouped.length - 1] = new Rule(
        previous.identifier,
        [...previous.equations, ...node.equations],
        previous.identifier.loc,
      );
    } else {
      grouped.push(node);
    }
  }
  return grouped;
}

const ruleArity = (rule: Rule): number => rule.equations[0]?.patterns.length ?? 0;

/** Whether two rules are clauses of one predicate: the same name and arity. */
const samePredicate = (a: Rule, b: Rule): boolean =>
  a.identifier.value === b.identifier.value && ruleArity(a) === ruleArity(b);

export { prolog } from "./language.js";