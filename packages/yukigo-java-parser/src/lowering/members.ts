/**
 * Fields and methods. A static field is a field of the class itself (core
 * J7), and references to it are field accesses on its class (see `fieldValue`).
 */
import {
  Attribute,
  Equation,
  type Expression,
  Method,
  NativeBody,
  New,
  Raise,
  Self,
  Sequence,
  type Statement,
  UnguardedBody,
  type Pattern,
  RestPattern,
  VariablePattern,
  type Visibility,
} from "yukigo-ast";
import type { FieldDecl, Member, MethodDecl, Modifier, Param } from "../parser/syntax.js";
import { assignField, defaultValue, loc, seq, str, sym } from "./builders.js";
import { hasModifier, signatureOf } from "./classTable.js";
import type { LoweringContext } from "./context.js";
import { lowerValue } from "./expression.js";
import { lowerBlock } from "./statements.js";

/** A method's parameters; varargs (`int... xs`) is a rest parameter, an array in the body. */
export const patternsOf = (params: Param[], ctx: LoweringContext): Pattern[] =>
  params.map((p) => {
    if (p.varargs) {
      ctx.declare(p.name, { ...p.type, dims: p.type.dims + 1 });
      return new RestPattern(sym(p.name));
    }
    ctx.declare(p.name, p.type);
    return new VariablePattern(sym(p.name));
  });

export const equation = (patterns: Pattern[], body: Sequence | NativeBody, line?: number): Equation =>
  new Equation(patterns, body instanceof Sequence ? new UnguardedBody(body) : body, undefined, loc(line));

const initialValue = (init: FieldDecl["declarators"][number]["init"], type: FieldDecl["type"], ctx: LoweringContext): Expression =>
  init === undefined ? defaultValue(type) : lowerValue(init, ctx, type).node;

/** `private` and `protected` (core D10). Package access is not modelled: it is public. */
const visibilityOf = (modifiers: Modifier[]): Visibility | undefined =>
  hasModifier(modifiers, "private") ? "private" : hasModifier(modifiers, "protected") ? "protected" : undefined;

/** A field's attributes: each declarator is one, static ones belonging to the class itself. */
export const lowerField = (field: FieldDecl, ctx: LoweringContext, isInterface: boolean): Statement[] => {
  const isStatic = isInterface || hasModifier(field.modifiers, "static");
  const isFinal = hasModifier(field.modifiers, "final");
  const member = ctx.forMember(isStatic);
  const nodes = field.declarators.map((d) => {
    const type = { ...field.type, dims: field.type.dims + d.dims };
    return isStatic
      ? new Attribute(sym(d.name, field.line), initialValue(d.init, type, member), loc(field.line), isFinal && d.init !== undefined, visibilityOf(field.modifiers), true)
      : // An instance field starts at Java's default value; its initializer
        // runs in the constructor, after `super(...)` (J3), so it is assigned
        // there even when final, and is never a core constant.
        new Attribute(sym(d.name, field.line), defaultValue(type), loc(field.line), false, visibilityOf(field.modifiers));
  });
  return nodes;
};

/**
 * What a constructor runs right after `super(...)`, as javac compiles it: the
 * instance field initializers and instance initializer blocks, in textual order.
 */
export const instanceInitialization = (members: Member[], ctx: LoweringContext): Statement[] =>
  members.flatMap((m): Statement[] => {
    if (m.kind === "Initializer" && !m.isStatic) {
      return [lowerBlock(m.body, ctx.forMember(false))];
    }
    if (m.kind !== "Field" || hasModifier(m.modifiers, "static")) {
      return [];
    }
    return m.declarators
      .filter((d) => d.init !== undefined)
      .map((d) => {
        const type = { ...m.type, dims: m.type.dims + d.dims };
        return assignField(new Self(loc(m.line)), d.name, initialValue(d.init, type, ctx.forMember(false)), m.line);
      });
  });

/** What an abstract method does if it is ever reached: Java rejects such a program before it runs. */
const abstractBody = (method: MethodDecl, className: string): Sequence =>
  seq([new Raise(new New(sym("AbstractMethodError"), [str(`${className}.${method.name}`)]))]);

const methodBody = (method: MethodDecl, ctx: LoweringContext): Sequence | NativeBody => {
  if (hasModifier(method.modifiers, "native")) {
    return new NativeBody(loc(method.line), `${ctx.className}.${method.name}/${method.params.length}`);
  }
  return method.body === undefined ? abstractBody(method, ctx.className) : lowerBlock(method.body, ctx);
};

export const lowerMethod = (method: MethodDecl, ctx: LoweringContext): Method => {
  const isStatic = hasModifier(method.modifiers, "static");
  const member = ctx.forMember(isStatic, method.returnType);
  return member.scoped(() => {
    const patterns = patternsOf(method.params, member);
    const isAbstract = method.body === undefined && !hasModifier(method.modifiers, "native");
    const signature = signatureOf(method.params, ctx.table.get(ctx.className)?.typeParams ?? []);
    return new Method(sym(method.name, method.line), [equation(patterns, methodBody(method, member), method.line)], loc(method.line), isAbstract, isStatic, visibilityOf(method.modifiers), signature);
  });
};
