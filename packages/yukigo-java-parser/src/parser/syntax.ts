/**
 * The Java syntax tree the grammar builds. It mirrors the source closely and
 * knows nothing of yukigo: `src/lowering` turns it into yukigo's AST.
 */
import type { Expr } from "./expressions.js";

/** A type as written: `int`, `String[]`, `List<Integer>`. Packages are dropped. */
export interface TypeRef {
  name: string;
  args: TypeRef[];
  dims: number;
}

export interface Located {
  line?: number;
}

export interface Modifier {
  modifier?: string;
  annotation?: string;
}

export interface Unit {
  kind: "Unit";
  types: TypeDecl[];
}

export type TypeDecl = ClassDecl | EnumDecl;

export interface ClassDecl extends Located {
  kind: "Class";
  modifiers: Modifier[];
  name: string;
  typeParams: string[];
  superclass?: TypeRef;
  interfaces: TypeRef[];
  members: Member[];
  isInterface: boolean;
}

export interface EnumConstant extends Located {
  name: string;
  args: Expr[];
  /** A constant with a body of its own is an instance of an anonymous subclass. */
  body?: Member[];
}

export interface EnumDecl extends Located {
  kind: "Enum";
  modifiers: Modifier[];
  name: string;
  interfaces: TypeRef[];
  constants: EnumConstant[];
  members: Member[];
}

export type Member = FieldDecl | MethodDecl | ConstructorDecl | ClassDecl | EnumDecl | Initializer;

export interface Declarator {
  name: string;
  dims: number;
  init?: Expr;
}

export interface FieldDecl extends Located {
  kind: "Field";
  modifiers: Modifier[];
  type: TypeRef;
  declarators: Declarator[];
}

export interface Param {
  name: string;
  type: TypeRef;
  varargs: boolean;
}

export interface MethodDecl extends Located {
  kind: "Method";
  modifiers: Modifier[];
  returnType: TypeRef;
  name: string;
  params: Param[];
  body?: Block;
}

export interface ConstructorDecl extends Located {
  kind: "Constructor";
  modifiers: Modifier[];
  name: string;
  params: Param[];
  body: Block;
}

export interface Initializer extends Located {
  kind: "Initializer";
  isStatic: boolean;
  body: Block;
}


export interface Block extends Located {
  kind: "Block";
  statements: Stmt[];
}
export interface LocalVar extends Located {
  kind: "LocalVar";
  type: TypeRef;
  declarators: Declarator[];
}
export interface LocalClass extends Located {
  kind: "LocalClass";
  declaration: TypeDecl;
}
export interface ExprStmt extends Located {
  kind: "ExprStmt";
  expression: Expr;
}
export interface IfStmt extends Located {
  kind: "If";
  condition: Expr;
  then: Stmt;
  else?: Stmt;
}
export interface WhileStmt extends Located {
  kind: "While";
  condition: Expr;
  body: Stmt;
}
export interface DoWhileStmt extends Located {
  kind: "DoWhile";
  condition: Expr;
  body: Stmt;
}
export interface ForStmt extends Located {
  kind: "For";
  init: Stmt[];
  condition?: Expr;
  update: Expr[];
  body: Stmt;
}
export interface ForEachStmt extends Located {
  kind: "ForEach";
  type: TypeRef;
  name: string;
  iterable: Expr;
  body: Stmt;
}
export interface ReturnStmt extends Located {
  kind: "Return";
  expression?: Expr;
}
export interface JumpStmt extends Located {
  kind: "Break" | "Continue";
  label?: string;
}
export interface ThrowStmt extends Located {
  kind: "Throw";
  expression: Expr;
}
export interface CatchClause extends Located {
  types: TypeRef[];
  name: string;
  body: Block;
}
export interface TryStmt extends Located {
  kind: "Try";
  body: Block;
  catches: CatchClause[];
  finally?: Block;
}
export interface CaseLabel extends Located {
  kind: "Case";
  expression: Expr;
}
export interface DefaultLabel extends Located {
  kind: "Default";
}
export interface SwitchStmt extends Located {
  kind: "Switch";
  selector: Expr;
  items: Array<CaseLabel | DefaultLabel | Stmt>;
}
export interface LabeledStmt extends Located {
  kind: "Labeled";
  label: string;
  body: Stmt;
}
export interface EmptyStmt extends Located {
  kind: "Empty";
}

export type Stmt =
  | Block
  | LocalVar
  | LocalClass
  | ExprStmt
  | IfStmt
  | WhileStmt
  | DoWhileStmt
  | ForStmt
  | ForEachStmt
  | ReturnStmt
  | JumpStmt
  | ThrowStmt
  | TryStmt
  | SwitchStmt
  | LabeledStmt
  | EmptyStmt;

export type * from "./expressions.js";
