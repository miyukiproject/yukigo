/**
 * Enums, rewritten as the class javac makes of them, before any lowering:
 * a final class that extends `Enum`, with one static final field per
 * constant, built in order with its name and ordinal, and the static methods
 * `values()` and `valueOf(String)`. Each constructor takes the name and the
 * ordinal first and passes them to `Enum`'s. A constant with a body is an
 * instance of an anonymous subclass. A nested enum is static.
 */
import type {
  Block,
  ClassDecl,
  ConstructorDecl,
  EnumConstant,
  EnumDecl,
  Expr,
  Member,
  MethodDecl,
  Modifier,
  Param,
  Stmt,
  TypeDecl,
  TypeRef,
} from "../parser/syntax.js";
import { explicitCall } from "./constructors.js";

const NAME = "#name";
const ORDINAL = "#ordinal";
const VALUES = "#values";

const type = (name: string, dims = 0, args: TypeRef[] = []): TypeRef => ({ name, args, dims });
const mods = (...names: string[]): Modifier[] => names.map((modifier) => ({ modifier }));
const name = (text: string, line?: number): Expr => ({ kind: "Name", name: text, line });
const block = (statements: Stmt[], line?: number): Block => ({ kind: "Block", statements, line });
const literal = (value: string | number, line?: number): Expr =>
  typeof value === "number" ? { kind: "Literal", type: "int", value, line } : { kind: "Literal", type: "String", value, line };

/** The name and the ordinal, the parameters every constructor of an enum takes first. */
const hidden: Param[] = [
  { name: NAME, type: type("String"), varargs: false },
  { name: ORDINAL, type: type("int"), varargs: false },
];

/** A constructor taking the name and the ordinal first: `this(...)` passes them on, else `super(name, ordinal)` comes first. */
const withHiddenParams = (decl: ConstructorDecl): ConstructorDecl => {
  const forwarded: Expr[] = [name(NAME), name(ORDINAL)];
  const call = explicitCall(decl.body.statements);
  const statements: Stmt[] =
    call !== undefined && !call.isSuper
      ? [{ kind: "ExprStmt", expression: { ...call, args: [...forwarded, ...call.args] }, line: call.line }, ...decl.body.statements.slice(1)]
      : [{ kind: "ExprStmt", expression: { kind: "ConstructorCall", isSuper: true, args: forwarded, line: decl.line }, line: decl.line }, ...decl.body.statements];
  return { ...decl, modifiers: mods("private"), params: [...hidden, ...decl.params], body: { ...decl.body, statements } };
};

const constructorsOf = (decl: EnumDecl): ConstructorDecl[] => {
  const declared = decl.members.filter((m): m is ConstructorDecl => m.kind === "Constructor");
  const all = declared.length > 0 ? declared : [{ kind: "Constructor" as const, modifiers: [], name: decl.name, params: [], body: block([]), line: decl.line }];
  return all.map(withHiddenParams);
};

/** `public static final Color RED = new Color("RED", 0, args...)`, or `new Color(...) { body }`. */
const constantField = (decl: EnumDecl, constant: EnumConstant, ordinal: number): Member => ({
  kind: "Field",
  modifiers: mods("public", "static", "final"),
  type: type(decl.name),
  declarators: [
    {
      name: constant.name,
      dims: 0,
      init: {
        kind: "New",
        type: type(decl.name),
        args: [literal(constant.name, constant.line), literal(ordinal, constant.line), ...constant.args],
        body: constant.body,
        line: constant.line,
      },
    },
  ],
  line: constant.line,
});

/** The constants in order, in an array no program can name. */
const valuesField = (decl: EnumDecl): Member => ({
  kind: "Field",
  modifiers: mods("private", "static", "final"),
  type: type(decl.name, 1),
  declarators: [{ name: VALUES, dims: 0, init: { kind: "ArrayInit", elements: decl.constants.map((c) => name(c.name, c.line)), line: decl.line } }],
  line: decl.line,
});

/** `values()`: a copy of the constants, as Java gives a new array each time. */
const valuesMethod = (decl: EnumDecl): MethodDecl => ({
  kind: "Method",
  modifiers: mods("public", "static"),
  returnType: type(decl.name, 1),
  name: "values",
  params: [],
  body: block([
    {
      kind: "Return",
      expression: {
        kind: "NewArray",
        type: type(decl.name),
        sizes: [],
        extraDims: 1,
        init: { kind: "ArrayInit", elements: decl.constants.map((c) => name(c.name, c.line)) },
      },
    },
  ]),
  line: decl.line,
});

/** `valueOf(String)`: the constant with that name, else `IllegalArgumentException`. */
const valueOfMethod = (decl: EnumDecl): MethodDecl => {
  const each = "#constant";
  const matches: Expr = {
    kind: "Call",
    target: { kind: "Call", target: name(each), name: "name", args: [] },
    name: "equals",
    args: [name("name")],
  };
  const message: Expr = { kind: "Binary", op: "+", left: literal(`No enum constant ${decl.name}.`), right: name("name") };
  return {
    kind: "Method",
    modifiers: mods("public", "static"),
    returnType: type(decl.name),
    name: "valueOf",
    params: [{ name: "name", type: type("String"), varargs: false }],
    body: block([
      {
        kind: "ForEach",
        type: type(decl.name),
        name: each,
        iterable: name(VALUES),
        body: { kind: "If", condition: matches, then: { kind: "Return", expression: name(each) } },
      },
      { kind: "Throw", expression: { kind: "New", type: type("IllegalArgumentException"), args: [message] } },
    ]),
    line: decl.line,
  };
};

const others = (decl: EnumDecl): Member[] => decl.members.filter((m) => m.kind !== "Constructor").map(withoutEnums);

/** The class an enum stands for. */
export const enumClass = (decl: EnumDecl, nested: boolean): ClassDecl => ({
  kind: "Class",
  modifiers: [...decl.modifiers, ...mods("final", ...(nested ? ["static"] : []))],
  name: decl.name,
  typeParams: [],
  superclass: type("Enum", 0, [type(decl.name)]),
  interfaces: decl.interfaces,
  members: [
    ...decl.constants.map((c, i) => constantField(decl, c, i)),
    valuesField(decl),
    valuesMethod(decl),
    valueOfMethod(decl),
    ...constructorsOf(decl),
    ...others(decl),
  ],
  isInterface: false,
  line: decl.line,
});

/** A member with any enum in it, at any depth, rewritten as a class. */
const withoutEnums = (member: Member): Member => {
  if (member.kind === "Enum") {
    return enumClass(member, true);
  }
  return member.kind === "Class" ? { ...member, members: member.members.map(withoutEnums) } : member;
};

/** The unit's types with every enum, at any depth, rewritten as a class. */
export const expandEnums = (types: TypeDecl[]): ClassDecl[] =>
  types.map((t) => (t.kind === "Enum" ? enumClass(t, false) : (withoutEnums(t) as ClassDecl)));
