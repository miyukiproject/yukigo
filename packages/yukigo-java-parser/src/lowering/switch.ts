/**
 * `switch`. When no case falls through into the next one, it means the same
 * as an `if` chain on a temporary holding the selector, which is what it
 * lowers to. Any other is a core `Switch` that falls through.
 */
import {
  Case,
  ComparisonOperation,
  type Expression,
  If,
  LogicalBinaryOperation,
  type Statement,
  Switch,
  Variable,
} from "yukigo-ast";
import type { CaseLabel, DefaultLabel, Stmt, SwitchStmt } from "../parser/syntax.js";
import { loc, seq, sym } from "./builders.js";
import type { LoweringContext } from "./context.js";
import { asNumber, typed, type Typed } from "./conversions.js";
import { lowerExpr } from "./expression.js";
import { lowerStatements } from "./statements.js";
import { isNumeric, unbox } from "./types.js";

interface Group {
  labels: Array<CaseLabel | DefaultLabel>;
  body: Stmt[];
}

const isLabel = (item: SwitchStmt["items"][number]): item is CaseLabel | DefaultLabel =>
  item.kind === "Case" || item.kind === "Default";

/** Labels with the statements that follow them, up to the next label. */
const groupsOf = (items: SwitchStmt["items"]): Group[] => {
  const groups: Group[] = [];
  for (const item of items) {
    addItem(groups, item);
  }
  return groups;
};

/** A label opens a group, or joins the previous one while that has no statements yet. */
const addItem = (groups: Group[], item: SwitchStmt["items"][number]): void => {
  const current = groups.at(-1);
  if (!isLabel(item)) {
    current?.body.push(item);
  } else if (current === undefined || current.body.length > 0) {
    groups.push({ labels: [item], body: [] });
  } else {
    current.labels.push(item);
  }
};

/** Statements a `break` inside them would leave: anything but a nested loop or switch. */
const nested = (stmt: Stmt): Stmt[] => {
  const children: Partial<Record<Stmt["kind"], (s: never) => Stmt[]>> = {
    Block: (s: Extract<Stmt, { kind: "Block" }>) => s.statements,
    If: (s: Extract<Stmt, { kind: "If" }>) => [s.then, ...(s.else === undefined ? [] : [s.else])],
    Labeled: (s: Extract<Stmt, { kind: "Labeled" }>) => [s.body],
    Try: (s: Extract<Stmt, { kind: "Try" }>) => [s.body, ...s.catches.map((c) => c.body), ...(s.finally === undefined ? [] : [s.finally])],
  };
  const of = children[stmt.kind] as ((s: Stmt) => Stmt[]) | undefined;
  return of === undefined ? [] : of(stmt);
};

/** A `break` with no label: it leaves the innermost loop or switch. */
const isPlainBreak = (stmt: Stmt | undefined): boolean => stmt?.kind === "Break" && stmt.label === undefined;

const breaks = (stmt: Stmt): boolean => isPlainBreak(stmt) || nested(stmt).some(breaks);

/** Whether control never reaches the end of the statements: they end in a jump, a `return` or a `throw`. */
const ends = (body: Stmt[]): boolean => ["Break", "Continue", "Return", "Throw"].includes(body.at(-1)?.kind ?? "");

/** Whether every group but the last ends the switch, and no other `break` leaves it. */
const fallsThrough = (groups: Group[]): boolean =>
  groups.some((group, i) => {
    const body = withoutBreak(group.body);
    return (i < groups.length - 1 && !ends(group.body)) || body.some(breaks);
  });

const withoutBreak = (body: Stmt[]): Stmt[] => (isPlainBreak(body.at(-1)) ? body.slice(0, -1) : body);

/**
 * Whether the selector matches one of the labels: by value (`Equal`, across
 * numeric types) for numbers and chars, and with `equals` for strings, which Java compares by content in a
 * `switch` though `==` compares their references.
 */
const matches = (selector: Typed, labels: CaseLabel[], ctx: LoweringContext): Expression => {
  const test = selector.type.name === "String" || isNumeric(unbox(selector.type)) ? "Equal" : "Same";
  return labels
    .map((label): Expression => new ComparisonOperation(test, asNumber(selector), asNumber(caseValue(label, selector, ctx))))
    .reduce((a, b) => new LogicalBinaryOperation("Or", a, b));
};

/** A case's value. On an enum a case names a constant bare (`case RED:`), which is the enum's static field. */
const caseValue = (label: CaseLabel, selector: Typed, ctx: LoweringContext): Typed => {
  const { expression } = label;
  const isEnum = ctx.table.get(selector.type.name)?.superclass === "Enum";
  return expression.kind === "Name" && isEnum
    ? lowerExpr({ kind: "FieldAccess", target: { kind: "Name", name: selector.type.name, line: label.line }, name: expression.name, line: label.line }, ctx)
    : lowerExpr(expression, ctx);
};

const caseLabels = (group: Group): CaseLabel[] => group.labels.filter((l): l is CaseLabel => l.kind === "Case");

const asIfChain = (groups: Group[], selector: Typed, ctx: LoweringContext): Statement => {
  const fallback = groups.find((g) => g.labels.some((l) => l.kind === "Default"));
  const otherwise = seq(fallback === undefined ? [] : lowerStatements(withoutBreak(fallback.body), ctx));
  return groups
    .filter((g) => caseLabels(g).length > 0 && g !== fallback)
    .reduceRight<Statement>(
      (rest, g) => new If(matches(selector, caseLabels(g), ctx), seq(lowerStatements(withoutBreak(g.body), ctx)), seq([rest])),
      otherwise,
    );
};

const asSwitch = (groups: Group[], selector: Typed, ctx: LoweringContext): Statement => {
  const cases = groups.flatMap((g) =>
    caseLabels(g).map((label) => new Case(caseValue(label, selector, ctx).node, seq(lowerStatements(g.body, ctx)))),
  );
  // `default` may come before other cases: from it, control falls through the groups after it.
  const at = groups.findIndex((g) => g.labels.some((l) => l.kind === "Default"));
  const fallback = at < 0 ? undefined : { labels: [], body: groups.slice(at).flatMap((g) => g.body) };
  return new Switch(selector.node, cases, fallback === undefined ? undefined : seq(lowerStatements(fallback.body, ctx)), undefined, true);
};

/** A `switch`. One with a label is always a core `Switch`, so a `break` with that label can leave it. */
export const lowerSwitch = (node: SwitchStmt, ctx: LoweringContext, label?: string): Statement[] => {
  const groups = groupsOf(node.items);
  const value = lowerExpr(node.selector, ctx);
  const name = ctx.fresh("switch");
  const selector = typed(sym(name), value.type);
  const lowered = ctx.scoped(() => (label !== undefined || fallsThrough(groups) ? asSwitch(groups, selector, ctx) : asIfChain(groups, selector, ctx)));
  return [new Variable(sym(name, node.line), value.node, undefined, loc(node.line)), lowered];
};
