/**
 * Names and field accesses. A bare name inside a method reads a field of
 * `this` through the core's implicit receiver; a static field is a global; a
 * field of another object goes through an intrinsic, as the core has no node
 * for it.
 */
import { Self } from "yukigo-ast";
import type { FieldAccess, Name, TypeRef } from "../parser/syntax.js";
import { fieldOf, intrinsic, loc, sym } from "./builders.js";
import { substitute, type FieldInfo } from "./classTable.js";
import { JavaUnsupported, type LoweringContext } from "./context.js";
import { typed, type Typed } from "./conversions.js";
import { lowerExpr } from "./expression.js";
import { isArray, T, typeRef } from "./types.js";

/** The type a reference to a class has, so that calls on it are static. */
export const classType = (name: string): TypeRef => typeRef("Class", 0, [typeRef(name)]);

/** The class a static type names when it is a reference to a class itself. */
export const classOf = (type: TypeRef): string | undefined =>
  type.name === "Class" && type.dims === 0 ? type.args.at(0)?.name : undefined;

/**
 * A field's value: a static one is a field of its declaring class itself, `Counter.count`, the class reached as `classReference` says.
 */
export const fieldValue = (field: FieldInfo, name: string, ctx: LoweringContext, line?: number): Typed =>
  typed(field.isStatic ? fieldOf(ctx.classReference(field.owner, line), name, line) : sym(name, line), field.type);

export const lowerName = (node: Name, ctx: LoweringContext): Typed => {
  const resolution = ctx.resolve(node.name);
  switch (resolution.kind) {
    case "local":
      return typed(sym(node.name, node.line), resolution.type);
    case "field":
      return fieldValue(resolution.field, node.name, ctx, node.line);
    case "class":
      return typed(ctx.classReference(resolution.name, node.line), classType(resolution.name));
    case "unknown":
      return typed(sym(node.name, node.line), T.object);
  }
};

/** The static field `name` of class `className`, a field of the class that declares it. */
const staticField = (className: string, name: string, ctx: LoweringContext, line?: number): Typed => {
  if (ctx.table.get(name)?.enclosing === className) {
    // `Outer.Inner`: a member class, reached as a field of its class (J9).
    return typed(ctx.classReference(name, line), classType(name));
  }
  const field = ctx.table.field(className, name);
  if (field === undefined) {
    throw new JavaUnsupported(`unknown static field ${className}.${name}`, line);
  }
  return fieldValue(field, name, ctx, line);
};

/** `this.x`: the bare field, unless a local hides it. */
const ownField = (name: string, ctx: LoweringContext, line?: number): Typed => {
  const field = ctx.table.field(ctx.className, name);
  if (field === undefined) {
    return instanceField(name, T.object, ctx, line);
  }
  return field.isStatic ? fieldValue(field, name, ctx, line) : instanceField(name, field.type, ctx, line);
};

const instanceField = (name: string, type: TypeRef, ctx: LoweringContext, line?: number): Typed =>
  ctx.local(name) === undefined ? typed(sym(name, line), type) : typed(fieldOf(new Self(loc(line)), name, line), type);

/** The field `name` of the object `target` evaluates to. */
const objectField = (target: Typed, name: string, ctx: LoweringContext, line?: number): Typed => {
  if (isArray(target.type) && name === "length") {
    return typed(intrinsic("alen", target.node), T.int);
  }
  const field = ctx.table.field(target.type.name, name);
  if (field === undefined) {
    return typed(fieldOf(target.node, name, line), T.object);
  }
  if (field.isStatic) {
    return fieldValue(field, name, ctx, line);
  }
  return typed(fieldOf(target.node, name, line), substitute(ctx.table, field.type, target.type, field.owner));
};

/** Whether a field access's target is this instance: `this`, `super`, or `C.this` in class `C`. */
export const isOwnTarget = (target: FieldAccess["target"], ctx: LoweringContext): boolean =>
  (target.kind === "Super" && target.qualifier === undefined) ||
  (target.kind === "This" && (target.qualifier === undefined || target.qualifier === ctx.className));

export const lowerFieldAccess = (node: FieldAccess, ctx: LoweringContext): Typed => {
  if (isOwnTarget(node.target, ctx)) {
    return ownField(node.name, ctx, node.line);
  }
  if (node.target.kind === "Super") {
    throw new JavaUnsupported("a field of a qualified super", node.line);
  }
  const target = lowerExpr(node.target, ctx);
  const owner = classOf(target.type);
  return owner === undefined ? objectField(target, node.name, ctx, node.line) : staticField(owner, node.name, ctx, node.line);
};
