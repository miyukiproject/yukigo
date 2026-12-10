/**
 * Fields and methods. Static fields are globals named `Class.field` (see
 * `staticFieldName`); the core has class-side methods but no class-side state.
 */
import {
  Attribute,
  Equation,
  type Expression,
  Method,
  NativeBody,
  New,
  Raise,
  Sequence,
  type Statement,
  UnguardedBody,
  Variable,
  type Pattern,
  RestPattern,
  VariablePattern,
  type Visibility,
} from "yukigo-ast";
import type { FieldDecl, MethodDecl, Modifier, Param } from "../parser/syntax.js";
import { defaultValue, loc, seq, str, sym } from "./builders.js";
import { hasModifier } from "./classTable.js";
import { staticFieldName, type LoweringContext } from "./context.js";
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

/** Instance fields become attributes; static ones, globals declared after every class. */
export const lowerField = (field: FieldDecl, ctx: LoweringContext, isInterface: boolean): { attributes: Statement[]; statics: Statement[] } => {
  const isStatic = isInterface || hasModifier(field.modifiers, "static");
  const isFinal = hasModifier(field.modifiers, "final");
  const member = ctx.forMember(isStatic);
  const nodes = field.declarators.map((d) => {
    const type = { ...field.type, dims: field.type.dims + d.dims };
    const value = initialValue(d.init, type, member);
    return isStatic
      ? new Variable(sym(staticFieldName(ctx.className, d.name), field.line), value, undefined, loc(field.line), isFinal)
      : // A blank final is assigned once, by a constructor; Java rejects any
        // other assignment before the program runs, so only an initialized
        // final is a constant here.
        new Attribute(sym(d.name, field.line), value, loc(field.line), isFinal && d.init !== undefined, visibilityOf(field.modifiers));
  });
  return isStatic ? { attributes: [], statics: nodes } : { attributes: nodes, statics: [] };
};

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
    return new Method(sym(method.name, method.line), [equation(patterns, methodBody(method, member), method.line)], loc(method.line), isAbstract, isStatic, visibilityOf(method.modifiers));
  });
};
