/**
 * Anonymous and local classes, lifted out of the code that declares them as
 * javac does: each becomes a member class of the class being lowered, inner
 * in instance code and static in static code. The locals it reads, which Java
 * requires to be effectively final, are copied into fields of their own that
 * its constructor sets, so its code reads them as fields.
 */
import { New, type Statement } from "yukigo-ast";
import type { ClassDecl, ConstructorDecl, Expr, LocalClass, Member, New as JavaNew, Param, Stmt, TypeRef } from "../parser/syntax.js";
import { loc, sym, withSignature } from "./builders.js";
import { lowerClassAs } from "./classes.js";
import { classInfo } from "./classTable.js";
import { explicitCall } from "./constructors.js";
import { JavaUnsupported, type LoweringContext } from "./context.js";
import { typed, type Typed } from "./conversions.js";
import { enumClass } from "./enums.js";

/** The pieces of a piece of the syntax tree. */
const children = (node: unknown): unknown[] => {
  if (Array.isArray(node)) {
    return node;
  }
  return typeof node === "object" && node !== null ? Object.values(node) : [];
};

const collectNames = (node: unknown, found: Set<string>): void => {
  const named = node as { kind?: unknown; name?: unknown } | null | undefined;
  if (named?.kind === "Name" && typeof named.name === "string") {
    found.add(named.name);
  }
  children(node).forEach((child) => collectNames(child, found));
};

/** Every name read anywhere in `node`, a piece of the syntax tree. */
const namesIn = (node: unknown): Set<string> => {
  const found = new Set<string>();
  collectNames(node, found);
  return found;
};

/** The locals in scope that the members read: what the lifted class captures. */
const capturedBy = (members: Member[], ctx: LoweringContext): Param[] => {
  const locals = ctx.locals();
  return [...namesIn(members)].flatMap((name): Param[] => {
    const type = locals.get(name);
    return type === undefined ? [] : [{ name, type, varargs: false }];
  });
};

const field = (param: Param): Member => ({
  kind: "Field",
  modifiers: [{ modifier: "private" }, { modifier: "final" }],
  type: param.type,
  declarators: [{ name: param.name, dims: 0 }],
});

/** `this.x = x`, for a captured local. */
const store = (param: Param): Stmt => ({
  kind: "ExprStmt",
  expression: {
    kind: "Assign",
    op: "=",
    target: { kind: "FieldAccess", target: { kind: "This" }, name: param.name },
    value: { kind: "Name", name: param.name },
  },
});

const name = (text: string): Expr => ({ kind: "Name", name: text });

/** Lowers a lifted class, which captures `captured`, as a member class of the class being lowered. */
const lift = (decl: ClassDecl, ctx: LoweringContext, captured: Param[], line?: number): void => {
  if (ctx.lifted === undefined) {
    throw new JavaUnsupported("lambdas, anonymous and local classes in an expression parsed on its own", line);
  }
  ctx.table.register(classInfo(decl, ctx.className));
  ctx.table.setCaptures(decl.name, captured);
  ctx.lifted.push(...lowerClassAs(decl, ctx.table, !ctx.isStatic).declarations);
};

const modifiersHere = (ctx: LoweringContext): ClassDecl["modifiers"] => (ctx.isStatic ? [{ modifier: "static" }] : []);

/**
 * `new T(args) { members }`: an instance of `Outer$n`, a class that extends
 * `T` (or implements it, for an interface) and takes the captured locals,
 * then `args`, which go on to `T`'s constructor.
 */
export const lowerAnonymous = (node: JavaNew & { body: Member[] }, args: Typed[], ctx: LoweringContext): Typed => {
  const isInterface = ctx.table.get(node.type.name)?.isInterface === true;
  if (isInterface && args.length > 0) {
    throw new JavaUnsupported("arguments to an anonymous class of an interface", node.line);
  }
  const captured = capturedBy(node.body, ctx);
  const superParams: Param[] = args.map((arg, i) => ({ name: `#arg${i}`, type: arg.type, varargs: false }));
  const className = ctx.table.anonymousName(ctx.className);
  const decl: ClassDecl = {
    kind: "Class",
    modifiers: modifiersHere(ctx),
    name: className,
    typeParams: [],
    ...heritage(node.type, isInterface),
    members: [...captured.map(field), anonymousConstructor(className, captured, isInterface ? undefined : superParams), ...node.body],
    isInterface: false,
    line: node.line,
  };
  // An anonymous class is created only here, which passes its captures itself.
  lift(decl, ctx, [], node.line);
  return instantiate(className, node, [...captured.map((p) => typed(sym(p.name, node.line), p.type)), ...args], ctx);
};

/** What an anonymous class of `type` extends, or implements for an interface. */
const heritage = (type: TypeRef, isInterface: boolean): Pick<ClassDecl, "superclass" | "interfaces"> =>
  isInterface ? { superclass: undefined, interfaces: [type] } : { superclass: type, interfaces: [] };

/** Takes the captured locals, then what goes on to the superclass's constructor (none for an interface). */
const anonymousConstructor = (className: string, captured: Param[], superParams: Param[] | undefined): ConstructorDecl => {
  const superCall: Stmt[] =
    superParams === undefined ? [] : [{ kind: "ExprStmt", expression: { kind: "ConstructorCall", isSuper: true, args: superParams.map((p) => name(p.name)) } }];
  return {
    kind: "Constructor",
    modifiers: [],
    name: className,
    params: [...captured, ...(superParams ?? [])],
    body: { kind: "Block", statements: [...superCall, ...captured.map(store)] },
  };
};

/** `new C(values)` of a lifted class, typed as `node`'s type. */
const instantiate = (className: string, node: Pick<JavaNew, "type" | "line">, values: Typed[], ctx: LoweringContext): Typed => {
  const { type, line } = node;
  const constructor = ctx.table.get(className)?.constructors.find((c) => c.params.length === values.length);
  const created = withSignature(new New(sym(className, line), values.map((v) => v.node), loc(line)), constructor?.signature);
  created.qualifier = ctx.newQualifier(className, line);
  return typed(created, type);
};

/** A constructor of a local class, taking the captured locals first. */
const capturing = (decl: ConstructorDecl, captured: Param[]): ConstructorDecl => ({
  ...decl,
  params: [...captured, ...decl.params],
  body: { ...decl.body, statements: capturingStatements(decl.body.statements, captured) },
});

/** Stores the captured locals after `super(...)`, or passes them on through `this(...)`. */
const capturingStatements = (statements: Stmt[], captured: Param[]): Stmt[] => {
  const call = explicitCall(statements);
  const stores = captured.map(store);
  if (call === undefined) {
    return [...stores, ...statements];
  }
  const [first, ...rest] = statements;
  return call.isSuper
    ? [first, ...stores, ...rest]
    : [{ kind: "ExprStmt", expression: { ...call, args: [...captured.map((p) => name(p.name)), ...call.args] } }, ...rest];
};

/**
 * A class declared in a method. It keeps its name; every `new` of it passes
 * the captured locals first (see `capturedArgs`), which inside the class
 * itself are its own fields.
 */
export const lowerLocalClass = (node: LocalClass, ctx: LoweringContext): Statement[] => {
  const declared = node.declaration.kind === "Enum" ? enumClass(node.declaration, true) : node.declaration;
  const captured = capturedBy(declared.members, ctx);
  const constructors = declared.members.filter((m): m is ConstructorDecl => m.kind === "Constructor");
  const all = constructors.length > 0 ? constructors : [{ kind: "Constructor" as const, modifiers: [], name: declared.name, params: [], body: { kind: "Block" as const, statements: [] } }];
  const decl: ClassDecl = {
    ...declared,
    modifiers: [...declared.modifiers, ...modifiersHere(ctx)],
    members: [...captured.map(field), ...all.map((c) => capturing(c, captured)), ...declared.members.filter((m) => m.kind !== "Constructor")],
  };
  lift(decl, ctx, captured, node.line);
  return [];
};

/** The captured locals a `new` of a local class passes before its own arguments. */
export const capturedArgs = (className: string, ctx: LoweringContext, line?: number): Typed[] =>
  ctx.table.captures(className).map((p) => typed(sym(p.name, line), p.type));
