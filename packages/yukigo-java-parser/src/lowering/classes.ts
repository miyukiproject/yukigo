/**
 * Classes and interfaces. Every class extends `Object` from the prelude. An
 * interface is an `Interface` that its implementors include as a
 * mixin, so its default methods are inherited; the core leaves its abstract
 * methods out, so they never hide an inherited implementation. With Java's
 * `superclass-first` lookup, a superclass's method wins over a default one.
 */
import { Attribute, Class, Implement, Interface, type Statement } from "yukigo-ast";
import type { ClassDecl, Initializer, Member, MethodDecl } from "../parser/syntax.js";
import { loc, seq, sym } from "./builders.js";
import { hasModifier, type ClassTable } from "./classTable.js";
import { LoweringContext } from "./context.js";
import { lowerConstructors } from "./constructors.js";
import { lowerField, lowerMethod, methodSignature } from "./members.js";
import { lowerBlock } from "./statements.js";

export interface LoweredClass {
  declarations: Statement[];
}

const ofKind = <K extends Member["kind"]>(members: Member[], kind: K): Array<Extract<Member, { kind: K }>> =>
  members.filter((m): m is Extract<Member, { kind: K }> => m.kind === kind);

const keepsMethod = (decl: ClassDecl) => (method: MethodDecl): boolean =>
  !decl.isInterface || method.body !== undefined || hasModifier(method.modifiers, "native");

/**
 * A static initializer runs where the static fields are initialized, in
 * textual order with them: a static field no program can name, whose
 * expression is the block.
 */
const staticInitializer = (block: Initializer, ctx: LoweringContext): Statement =>
  new Attribute(sym(ctx.fresh(`clinit:${ctx.className}:`)), lowerBlock(block.body, ctx.forMember(true)), loc(block.line), false, "private", true);

/** Fields and static initializer blocks, in textual order. */
const fieldsOf = (decl: ClassDecl, ctx: LoweringContext): Statement[] =>
  decl.members.flatMap((m): Statement[] => {
    if (m.kind === "Field") {
      return lowerField(m, ctx, decl.isInterface);
    }
    return m.kind === "Initializer" && m.isStatic ? [staticInitializer(m, ctx)] : [];
  });

const membersOf = (decl: ClassDecl, ctx: LoweringContext): LoweredClass => {
  // An interface's abstract method is its signature alone.
  const methods = ofKind(decl.members, "Method").flatMap((m) =>
    keepsMethod(decl)(m) ? [methodSignature(m), lowerMethod(m, ctx)] : [methodSignature(m)],
  );
  const constructors: Statement[] = decl.isInterface
    ? []
    : lowerConstructors(ofKind(decl.members, "Constructor"), decl.members, ctx);
  return { declarations: [...fieldsOf(decl, ctx), ...constructors, ...methods] };
};

const classNode = (decl: ClassDecl, table: ClassTable, body: Statement[], inner: boolean): Class | Interface => {
  const known = decl.interfaces.filter((i) => table.get(i.name)?.isInterface === true).map((i) => sym(i.name));
  if (decl.isInterface) {
    return new Interface(sym(decl.name, decl.line), known, seq(body), loc(decl.line));
  }
  const info = table.get(decl.name);
  const superclass = info?.superclass !== undefined && table.has(info.superclass) ? sym(info.superclass) : undefined;
  return new Class(
    {
      identifier: sym(decl.name, decl.line),
      extendsSymbol: superclass,
      includes: known,
      implementsNodes: decl.interfaces.map((i) => new Implement(sym(i.name), loc(decl.line))),
      inner,
      expression: seq(body),
    },
    loc(decl.line),
  );
};

/**
 * A class, with the classes nested in it as its member classes. A
 * non-static one is inner: each instance belongs to an instance of the class
 * it is declared in. A class nested in an interface is static, as in Java.
 */
export const lowerClass = (decl: ClassDecl, table: ClassTable, enclosing?: ClassDecl): LoweredClass => {
  const inner = enclosing !== undefined && !enclosing.isInterface && !decl.isInterface && !hasModifier(decl.modifiers, "static");
  return lowerClassAs(decl, table, inner);
};

/**
 * A class, inner or not. Enums were rewritten as classes before lowering
 * (enums.ts); anonymous and local classes found in its code join its member
 * classes (lifted.ts).
 */
export const lowerClassAs = (decl: ClassDecl, table: ClassTable, inner: boolean): LoweredClass => {
  const nested = decl.members.flatMap((m): Statement[] => (m.kind === "Class" ? lowerClass(m, table, decl).declarations : []));
  const ctx = new LoweringContext(table, decl.name);
  ctx.lifted = [];
  const own = membersOf(decl, ctx);
  return { declarations: [classNode(decl, table, [...own.declarations, ...nested, ...ctx.lifted], inner)] };
};
