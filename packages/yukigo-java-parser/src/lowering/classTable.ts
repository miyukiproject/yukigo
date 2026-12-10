/**
 * What lowering knows about the classes of a program and of the prelude:
 * their hierarchy and the types of their fields and methods.
 */
import type { ClassDecl, Member, MethodDecl, Modifier, TypeRef } from "../parser/syntax.js";
import { typeRef } from "./types.js";

export interface FieldInfo {
  type: TypeRef;
  isStatic: boolean;
  owner: string;
}

export interface MethodInfo {
  name: string;
  params: TypeRef[];
  returnType: TypeRef;
  isStatic: boolean;
  owner: string;
}

export interface ClassInfo {
  name: string;
  superclass?: string;
  interfaces: string[];
  isInterface: boolean;
  typeParams: string[];
  /** The type arguments this class passes to its superclass and interfaces. */
  supertypes: TypeRef[];
  fields: Map<string, FieldInfo>;
  methods: MethodInfo[];
}

export const hasModifier = (modifiers: Modifier[], name: string): boolean =>
  modifiers.some((m) => m.modifier === name);

export const hasAnnotation = (modifiers: Modifier[], name: string): boolean =>
  modifiers.some((m) => m.annotation === name);

const methodInfo = (owner: string, method: MethodDecl): MethodInfo => ({
  name: method.name,
  params: method.params.map((p) => p.type),
  returnType: method.returnType,
  isStatic: hasModifier(method.modifiers, "static"),
  owner,
});

const collectFields = (decl: ClassDecl, fields: Map<string, FieldInfo>): void => {
  for (const member of decl.members) {
    if (member.kind !== "Field") {
      continue;
    }
    // An interface's fields are constants: static, as in Java.
    const isStatic = decl.isInterface || hasModifier(member.modifiers, "static");
    for (const d of member.declarators) {
      fields.set(d.name, { type: { ...member.type, dims: member.type.dims + d.dims }, isStatic, owner: decl.name });
    }
  }
};

const isMethod = (member: Member): member is MethodDecl => member.kind === "Method";

/** A class's superclass: `Object` when it names none, except for interfaces and `Object` itself. */
const superclassOf = (decl: ClassDecl): string | undefined => {
  if (decl.superclass !== undefined) {
    return decl.superclass.name;
  }
  return decl.isInterface || decl.name === "Object" ? undefined : "Object";
};

const supertypesOf = (decl: ClassDecl): TypeRef[] =>
  decl.superclass === undefined ? decl.interfaces : [decl.superclass, ...decl.interfaces];

export const classInfo = (decl: ClassDecl): ClassInfo => {
  const fields = new Map<string, FieldInfo>();
  collectFields(decl, fields);
  const supertypes = supertypesOf(decl);
  return {
    name: decl.name,
    superclass: superclassOf(decl),
    interfaces: decl.interfaces.map((i) => i.name),
    isInterface: decl.isInterface,
    typeParams: decl.typeParams,
    supertypes,
    fields,
    methods: decl.members.filter(isMethod).map((m) => methodInfo(decl.name, m)),
  };
};

const directSupertypes = (info: ClassInfo): string[] =>
  info.superclass === undefined ? info.interfaces : [info.superclass, ...info.interfaces];

/** The classes lowering can see. A later declaration replaces an earlier one with the same name. */
export class ClassTable {
  private readonly classes = new Map<string, ClassInfo>();

  public register(info: ClassInfo): void {
    this.classes.set(info.name, info);
  }

  public get(name: string): ClassInfo | undefined {
    return this.classes.get(name);
  }

  public has(name: string): boolean {
    return this.classes.has(name);
  }

  /** The class, its superclasses and the interfaces of all of them, nearest first. */
  public ancestors(name: string): ClassInfo[] {
    const seen: ClassInfo[] = [];
    const pending = [name];
    for (let next = pending.shift(); next !== undefined; next = pending.shift()) {
      const info = this.classes.get(next);
      if (info !== undefined && !seen.includes(info)) {
        seen.push(info);
        pending.push(...directSupertypes(info));
      }
    }
    return seen;
  }

  public isSubtype(name: string, ancestor: string): boolean {
    return this.ancestors(name).some((info) => info.name === ancestor);
  }

  public field(className: string, field: string): FieldInfo | undefined {
    return this.ancestors(className)
      .map((info) => info.fields.get(field))
      .find((f) => f !== undefined);
  }

  /** The methods named `name` with `arity` parameters that `className` understands, nearest first. */
  public methods(className: string, name: string, arity: number): MethodInfo[] {
    return this.ancestors(className).flatMap((info) =>
      info.methods.filter((m) => m.name === name && m.params.length === arity),
    );
  }

  /** The type arguments `className` passes to `ancestor`, when it names them. */
  public typeArgumentsFor(type: TypeRef, ancestor: string): TypeRef[] {
    if (type.name === ancestor) {
      return type.args;
    }
    const info = this.classes.get(type.name);
    const parent = info?.supertypes.find((s) => this.isSubtype(s.name, ancestor));
    return parent === undefined ? [] : this.typeArgumentsFor(parent, ancestor);
  }
}

/** `type` with the type parameters of `owner` replaced by the arguments `receiver` gives them. */
export const substitute = (table: ClassTable, type: TypeRef, receiver: TypeRef, owner: string): TypeRef => {
  const params = table.get(owner)?.typeParams ?? [];
  const index = params.indexOf(type.name);
  if (index === -1) {
    return type;
  }
  const args = table.typeArgumentsFor(receiver, owner);
  const arg = args.at(index) ?? typeRef("Object");
  return { ...arg, dims: arg.dims + type.dims };
};
