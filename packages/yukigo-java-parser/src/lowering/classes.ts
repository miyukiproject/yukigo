/**
 * Classes and interfaces. Every class extends `Object` from the prelude. An
 * interface is a class with no superclass that its implementors include as a
 * mixin, so its default methods are inherited; its abstract methods are left
 * out, so they never hide an inherited implementation.
 */
import { Class, type Statement, Variable } from "yukigo-ast";
import type { ClassDecl, Initializer, Member, MethodDecl } from "../parser/syntax.js";
import { loc, seq, sym } from "./builders.js";
import { hasModifier, type ClassTable } from "./classTable.js";
import { JavaUnsupported, LoweringContext } from "./context.js";
import { lowerConstructors } from "./constructors.js";
import { lowerField, lowerMethod } from "./members.js";
import { lowerBlock } from "./statements.js";

export interface LoweredClass {
  declarations: Statement[];
  /** Static fields and static initializers, run in order once every class is declared. */
  statics: Statement[];
}

const ofKind = <K extends Member["kind"]>(members: Member[], kind: K): Array<Extract<Member, { kind: K }>> =>
  members.filter((m): m is Extract<Member, { kind: K }> => m.kind === kind);

const keepsMethod = (decl: ClassDecl) => (method: MethodDecl): boolean =>
  !decl.isInterface || method.body !== undefined || hasModifier(method.modifiers, "native");

/**
 * A static initializer runs where the static fields are initialized: the
 * value of a global no program can name, whose expression is the block.
 */
const staticInitializer = (block: Initializer, ctx: LoweringContext): Statement =>
  new Variable(sym(ctx.fresh(`clinit:${ctx.className}:`)), lowerBlock(block.body, ctx.forMember(true)), undefined, loc(block.line));

const membersOf = (decl: ClassDecl, ctx: LoweringContext): LoweredClass => {
  const fields = ofKind(decl.members, "Field").map((f) => lowerField(f, ctx, decl.isInterface));
  const methods = ofKind(decl.members, "Method").filter(keepsMethod(decl)).map((m) => lowerMethod(m, ctx));
  const blocks = ofKind(decl.members, "Initializer");
  const constructors: Statement[] = decl.isInterface
    ? []
    : lowerConstructors(ofKind(decl.members, "Constructor"), blocks.filter((b) => !b.isStatic), ctx);
  return {
    declarations: [...fields.flatMap((f) => f.attributes), ...constructors, ...methods],
    statics: [...fields.flatMap((f) => f.statics), ...blocks.filter((b) => b.isStatic).map((b) => staticInitializer(b, ctx))],
  };
};

const classNode = (decl: ClassDecl, table: ClassTable, body: Statement[]): Class => {
  const info = table.get(decl.name);
  const superclass = info?.superclass !== undefined && table.has(info.superclass) ? sym(info.superclass) : undefined;
  return new Class(
    {
      identifier: sym(decl.name, decl.line),
      extendsSymbol: superclass,
      includes: decl.interfaces.filter((i) => table.get(i.name)?.isInterface === true).map((i) => sym(i.name)),
      expression: seq(body),
    },
    loc(decl.line),
  );
};

/** A class, and the classes nested in it, which become top-level classes. */
export const lowerClass = (decl: ClassDecl, table: ClassTable): LoweredClass => {
  const nested = decl.members.flatMap((m): LoweredClass[] => {
    if (m.kind === "Enum") {
      throw new JavaUnsupported("enums", m.line);
    }
    return m.kind === "Class" ? [lowerClass(m, table)] : [];
  });
  const own = membersOf(decl, new LoweringContext(table, decl.name));
  return {
    declarations: [classNode(decl, table, own.declarations), ...nested.flatMap((n) => n.declarations)],
    statics: [...own.statics, ...nested.flatMap((n) => n.statics)],
  };
};
