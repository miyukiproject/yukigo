@{%
// A subset of Java, parsed into the plain syntax tree of `syntax.ts`.
// Lowering to yukigo's AST happens in `src/lowering`, which knows types.
const moo = require("moo");

const keywords = [
  "abstract", "boolean", "break", "byte", "case", "catch", "char", "class",
  "continue", "default", "do", "double", "else", "enum", "extends", "final",
  "finally", "float", "for", "if", "implements", "import", "instanceof", "int",
  "interface", "long", "native", "new", "package", "private", "protected",
  "public", "return", "short", "static", "strictfp", "super", "switch",
  "synchronized", "this", "throw", "throws", "transient", "try", "void",
  "volatile", "while", "true", "false", "null",
];

const base = moo.compile({
  ws: { match: /\s+/, lineBreaks: true },
  comment: { match: /\/\/.*?$|\/\*[\s\S]*?\*\//, lineBreaks: true },
  floatLit: /(?:\d[\d_]*\.[\d_]*(?:[eE][+-]?\d+)?|\.\d[\d_]*(?:[eE][+-]?\d+)?|\d[\d_]*[eE][+-]?\d+)[fFdD]?|\d[\d_]*[fFdD]/,
  hexLit: /0[xX][0-9a-fA-F_]+[lL]?/,
  binLit: /0[bB][01_]+[lL]?/,
  intLit: /\d[\d_]*[lL]?/,
  charLit: /'(?:\\(?:u+[0-9a-fA-F]{4}|[0-7]{1,3}|.)|[^'\\\n\r])'/,
  stringLit: /"(?:\\(?:u+[0-9a-fA-F]{4}|.)|[^"\\\n\r])*"/,
  identifier: { match: /[A-Za-z_$][A-Za-z0-9_$]*/, type: moo.keywords({ keyword: keywords }) },
  op: [
    "<<=", "...", "->", "::", "++", "--", "&&", "||", "==", "!=", "<=", ">=",
    "+=", "-=", "*=", "/=", "%=", "&=", "|=", "^=", "<<",
    "(", ")", "{", "}", "[", "]", ";", ",", ".", "@", "=", ">", "<", "!",
    "~", "?", ":", "+", "-", "*", "/", "&", "|", "^", "%",
  ],
});

// The tokens the grammar sees: whitespace and comments are skipped.
const lexer = Object.create(base);
lexer.next = function () {
  let token = base.next.call(this);
  while (token !== undefined && (token.type === "ws" || token.type === "comment")) {
    token = base.next.call(this);
  }
  return token;
};

const firstLine = (d) => {
  for (const x of d.flat(Infinity)) {
    if (x && typeof x.line === "number") return x.line;
  }
  return undefined;
};
const node = (kind, props, d) => ({ kind, line: firstLine(d), ...props });
const optional = (x, f) => (x === null ? undefined : f(x));
const list = (first, rest) => [first, ...rest.map((r) => r[r.length - 1])];
const unescape = (text) =>
  text.replace(/\\(u+[0-9a-fA-F]{4}|[0-7]{1,3}|.)/g, (_, e) => {
    const simple = { b: "\b", t: "\t", n: "\n", f: "\f", r: "\r", s: " ", '"': '"', "'": "'", "\\": "\\" };
    if (e[0] === "u") return String.fromCharCode(parseInt(e.replace(/^u+/, ""), 16));
    if (/^[0-7]/.test(e)) return String.fromCharCode(parseInt(e, 8));
    return simple[e] ?? e;
  });
const numberLiteral = (token, radix, prefix) => {
  const text = token.value.replace(/_/g, "");
  const isLong = /[lL]$/.test(text);
  const digits = text.replace(/[lL]$/, "").slice(prefix);
  const exact = BigInt((["", "0x", "0b"][[10, 16, 2].indexOf(radix)] ?? "") + digits).toString();
  return { kind: "Literal", line: token.line, type: isLong ? "long" : "int", value: parseInt(digits, radix), text: exact };
};
const floatLiteral = (token) => {
  const text = token.value.replace(/_/g, "");
  const isFloat = /[fF]$/.test(text);
  return { kind: "Literal", line: token.line, type: isFloat ? "float" : "double", value: parseFloat(text.replace(/[fFdD]$/, "")) };
};
// Statement expressions: the only expressions Java accepts as statements.
const statementExpressions = ["Assign", "PreIncrement", "Postfix", "Call", "New", "ConstructorCall"];
const binary = (d) => node("Binary", { op: d[1].value, left: d[0], right: d[2] }, d);
const shiftOp = (op) => (d) => node("Binary", { op, left: d[0], right: d[d.length - 1] }, d);
const assignable = ["Name", "FieldAccess", "Index"];
%}

@lexer lexer

# ── Compilation unit ─────────────────────────────────────────────────────────

unit -> packageDecl:? importDecl:* typeDecl:*
  {% (d) => ({ kind: "Unit", types: d[2].filter((t) => t !== null) }) %}

packageDecl -> annotation:* "package" qualifiedName ";" {% () => null %}
importDecl -> "import" "static":? qualifiedName ("." "*"):? ";" {% () => null %}

qualifiedName -> identifier ("." identifier):* {% (d) => list(d[0], d[1]).join(".") %}

identifier -> %identifier {% (d) => d[0].value %}

typeDecl -> classDecl {% id %}
  | ";" {% () => null %}

# ── Modifiers and annotations ────────────────────────────────────────────────

modifiers -> modifier:* {% (d) => d[0] %}

modifier -> ("public" | "private" | "protected" | "static" | "final" | "abstract"
  | "native" | "synchronized" | "transient" | "volatile" | "strictfp" | "default")
    {% (d) => ({ modifier: d[0][0].value, line: d[0][0].line }) %}
  | annotation {% id %}

annotation -> "@" qualifiedName annotationArgs:?
  {% (d) => ({ annotation: d[1].split(".").pop(), line: d[0].line }) %}

annotationArgs -> "(" ")" | "(" elementValue ("," elementValue):* ")"

elementValue -> conditional | identifier "=" conditional | "{" "}" | "{" conditional ("," conditional):* "}"

# ── Types ────────────────────────────────────────────────────────────────────

type -> primitiveType dims {% (d) => ({ name: d[0], args: [], dims: d[1] }) %}
  | classType dims {% (d) => ({ ...d[0], dims: d[1] }) %}

nonArrayType -> primitiveType {% (d) => ({ name: d[0], args: [], dims: 0 }) %}
  | classType {% (d) => ({ ...d[0], dims: 0 }) %}

primitiveType -> ("int" | "long" | "double" | "float" | "boolean" | "char" | "byte" | "short")
  {% (d) => d[0][0].value %}

# A qualified class type keeps its last segment: packages are not modelled.
classType -> classTypePart ("." classTypePart):*
  {% (d) => list(d[0], d[1]).pop() %}

classTypePart -> identifier typeArgs:? {% (d) => ({ name: d[0], args: d[1] ?? [], dims: 0 }) %}

typeArgs -> "<" ">" {% () => [] %}
  | "<" typeArg ("," typeArg):* ">" {% (d) => list(d[1], d[2]) %}

typeArg -> type {% id %}
  | "?" {% () => ({ name: "Object", args: [], dims: 0 }) %}
  | "?" ("extends" | "super") type {% (d) => d[2] %}

dims -> ("[" "]"):* {% (d) => d[0].length %}

typeParams -> "<" typeParam ("," typeParam):* ">" {% (d) => list(d[1], d[2]) %}

typeParam -> identifier {% id %}
  | identifier "extends" type ("&" type):* {% id %}

typeList -> type ("," type):* {% (d) => list(d[0], d[1]) %}

# ── Classes and interfaces ───────────────────────────────────────────────────

classDecl -> modifiers "class" identifier typeParams:? superclass:? interfaces:? classBody
    {% (d) => node("Class", {
      modifiers: d[0], name: d[2], typeParams: d[3] ?? [], superclass: d[4] ?? undefined,
      interfaces: d[5] ?? [], members: d[6], isInterface: false,
    }, [d[1]]) %}
  | modifiers "interface" identifier typeParams:? ("extends" typeList):? classBody
    {% (d) => node("Class", {
      modifiers: d[0], name: d[2], typeParams: d[3] ?? [], superclass: undefined,
      interfaces: d[4] ? d[4][1] : [], members: d[5], isInterface: true,
    }, [d[1]]) %}
  | modifiers "enum" identifier interfaces:? "{" enumConstants:? ",":? enumMembers:? "}"
    {% (d) => node("Enum", {
      modifiers: d[0], name: d[2], interfaces: d[3] ?? [], constants: d[5] ?? [], members: d[7] ?? [],
    }, [d[1]]) %}

superclass -> "extends" type {% (d) => d[1] %}
interfaces -> "implements" typeList {% (d) => d[1] %}

enumConstants -> enumConstant ("," enumConstant):* {% (d) => list(d[0], d[1]) %}

enumConstant -> annotation:* %identifier arguments:? classBody:?
  {% (d) => ({ name: d[1].value, args: d[2] ?? [], body: d[3] ?? undefined, line: d[1].line }) %}

enumMembers -> ";" member:* {% (d) => d[1].filter((m) => m !== null) %}

classBody -> "{" member:* "}" {% (d) => d[1].filter((m) => m !== null) %}

member -> fieldDecl {% id %}
  | methodDecl {% id %}
  | constructorDecl {% id %}
  | classDecl {% id %}
  | "static":? block {% (d) => node("Initializer", { isStatic: d[0] !== null, body: d[1] }, d) %}
  | ";" {% () => null %}

fieldDecl -> modifiers type varDeclarators ";"
  {% (d) => node("Field", { modifiers: d[0], type: d[1], declarators: d[2] }, d) %}

varDeclarators -> varDeclarator ("," varDeclarator):* {% (d) => list(d[0], d[1]) %}

varDeclarator -> identifier dims ("=" varInit):?
  {% (d) => ({ name: d[0], dims: d[1], init: optional(d[2], (x) => x[1]) }) %}

varInit -> expression {% id %}
  | arrayInit {% id %}

arrayInit -> "{" "}" {% (d) => node("ArrayInit", { elements: [] }, d) %}
  | "{" varInit ("," varInit):* ",":? "}" {% (d) => node("ArrayInit", { elements: list(d[1], d[2]) }, d) %}

methodDecl -> modifiers typeParams:? resultType identifier "(" params ")" dims throwsClause:? methodBody
  {% (d) => node("Method", {
    modifiers: d[0], returnType: { ...d[2], dims: d[2].dims + d[7] }, name: d[3], params: d[5], body: d[9],
  }, [d[2], d[4]]) %}

resultType -> type {% id %}
  | "void" {% (d) => ({ name: "void", args: [], dims: 0, line: d[0].line }) %}

methodBody -> block {% id %}
  | ";" {% () => undefined %}

throwsClause -> "throws" typeList

constructorDecl -> modifiers typeParams:? identifier "(" params ")" throwsClause:? block
  {% (d) => node("Constructor", { modifiers: d[0], name: d[2], params: d[4], body: d[7] }, [d[3]]) %}

params -> null {% () => [] %}
  | param ("," param):* {% (d) => list(d[0], d[1]) %}

param -> modifiers type "...":? identifier dims
  {% (d) => ({ name: d[3], type: { ...d[1], dims: d[1].dims + d[4] + (d[2] ? 1 : 0) }, varargs: d[2] !== null }) %}

# ── Statements ───────────────────────────────────────────────────────────────

block -> "{" blockStatement:* "}" {% (d) => node("Block", { statements: d[1] }, d) %}

blockStatement -> localVarDecl ";" {% id %}
  | statement {% id %}
  | classDecl {% (d) => node("LocalClass", { declaration: d[0] }, d) %}

localVarDecl -> modifiers type varDeclarators
  {% (d) => node("LocalVar", { type: d[1], declarators: d[2] }, d) %}

statement -> openStatement {% id %}
  | closedStatement {% id %}

# Open statements end in an `if` with no `else`: an `else` belongs to the
# nearest `if`, which keeps the grammar unambiguous.
openStatement -> "if" parExpr statement
    {% (d) => node("If", { condition: d[1], then: d[2], else: undefined }, d) %}
  | "if" parExpr closedStatement "else" openStatement
    {% (d) => node("If", { condition: d[1], then: d[2], else: d[4] }, d) %}
  | "while" parExpr openStatement {% (d) => node("While", { condition: d[1], body: d[2] }, d) %}
  | forHeader openStatement {% (d) => ({ ...d[0], body: d[1] }) %}
  | identifier ":" openStatement {% (d) => node("Labeled", { label: d[0], body: d[2] }, [d[1]]) %}

closedStatement -> simpleStatement {% id %}
  | "if" parExpr closedStatement "else" closedStatement
    {% (d) => node("If", { condition: d[1], then: d[2], else: d[4] }, d) %}
  | "while" parExpr closedStatement {% (d) => node("While", { condition: d[1], body: d[2] }, d) %}
  | forHeader closedStatement {% (d) => ({ ...d[0], body: d[1] }) %}
  | identifier ":" closedStatement {% (d) => node("Labeled", { label: d[0], body: d[2] }, [d[1]]) %}

forHeader -> "for" "(" forInit:? ";" expression:? ";" expressionList:? ")"
    {% (d) => node("For", { init: d[2] ?? [], condition: d[4] ?? undefined, update: d[6] ?? [] }, d) %}
  | "for" "(" modifiers type identifier ":" expression ")"
    {% (d) => node("ForEach", { type: d[3], name: d[4], iterable: d[6] }, d) %}

forInit -> localVarDecl {% (d) => [d[0]] %}
  | expressionList {% (d) => d[0].map((e) => ({ kind: "ExprStmt", line: e.line, expression: e })) %}

expressionList -> statementExpression ("," statementExpression):* {% (d) => list(d[0], d[1]) %}

simpleStatement -> block {% id %}
  | ";" {% (d) => node("Empty", {}, d) %}
  | statementExpression ";" {% (d) => node("ExprStmt", { expression: d[0] }, d) %}
  | "do" statement "while" parExpr ";" {% (d) => node("DoWhile", { body: d[1], condition: d[3] }, d) %}
  | "return" expression:? ";" {% (d) => node("Return", { expression: d[1] ?? undefined }, d) %}
  | "break" identifier:? ";" {% (d) => node("Break", { label: d[1] ?? undefined }, d) %}
  | "continue" identifier:? ";" {% (d) => node("Continue", { label: d[1] ?? undefined }, d) %}
  | "throw" expression ";" {% (d) => node("Throw", { expression: d[1] }, d) %}
  | "try" block catchClause:+ finallyClause:?
    {% (d) => node("Try", { body: d[1], catches: d[2], finally: d[3] ?? undefined }, d) %}
  | "try" block finallyClause {% (d) => node("Try", { body: d[1], catches: [], finally: d[2] }, d) %}
  | "switch" parExpr "{" switchItem:* "}" {% (d) => node("Switch", { selector: d[1], items: d[3] }, d) %}

statementExpression -> expression
  {% (d, _, reject) => (statementExpressions.includes(d[0].kind) ? d[0] : reject) %}

catchClause -> "catch" "(" modifiers classType ("|" classType):* identifier ")" block
  {% (d) => ({ types: list(d[3], d[4]), name: d[5], body: d[7], line: d[0].line }) %}

finallyClause -> "finally" block {% (d) => d[1] %}

switchItem -> "case" expression ":" {% (d) => node("Case", { expression: d[1] }, d) %}
  | "default" ":" {% (d) => node("Default", {}, d) %}
  | blockStatement {% id %}

parExpr -> "(" expression ")" {% (d) => d[1] %}

# ── Expressions ──────────────────────────────────────────────────────────────

expression -> assignment {% id %}
  | conditional {% id %}
  | lambda {% id %}

assignment -> postfix assignOp expression
  {% (d, _, reject) => (assignable.includes(d[0].kind)
    ? node("Assign", { op: d[1], target: d[0], value: d[2] }, d)
    : reject) %}

assignOp -> ("=" | "+=" | "-=" | "*=" | "/=" | "%=" | "&=" | "|=" | "^=" | "<<=") {% (d) => d[0][0].value %}
  | ">" ">=" {% () => ">>=" %}
  | ">" ">" ">=" {% () => ">>>=" %}

lambda -> "(" ")" "->" lambdaBody {% (d) => node("Lambda", { params: [], body: d[3] }, d) %}
  | identifier "->" lambdaBody {% (d) => node("Lambda", { params: [d[0]], body: d[2] }, [d[1]]) %}
  | "(" identifier ("," identifier):* ")" "->" lambdaBody
    {% (d) => node("Lambda", { params: list(d[1], d[2]), body: d[5] }, d) %}
  | "(" lambdaParam ("," lambdaParam):* ")" "->" lambdaBody
    {% (d) => {
      const params = list(d[1], d[2]);
      return node("Lambda", { params: params.map((p) => p.name), paramTypes: params.map((p) => p.type), body: d[5] }, d);
    } %}

lambdaParam -> modifiers type identifier {% (d) => ({ name: d[2], type: d[1] }) %}

lambdaBody -> expression {% id %}
  | block {% id %}

conditional -> logicalOr {% id %}
  | logicalOr "?" expression ":" conditionalOrLambda
    {% (d) => node("Conditional", { condition: d[0], then: d[2], else: d[4] }, d) %}

conditionalOrLambda -> conditional {% id %}
  | lambda {% id %}

logicalOr -> logicalOr "||" logicalAnd {% binary %} | logicalAnd {% id %}
logicalAnd -> logicalAnd "&&" bitOr {% binary %} | bitOr {% id %}
bitOr -> bitOr "|" bitXor {% binary %} | bitXor {% id %}
bitXor -> bitXor "^" bitAnd {% binary %} | bitAnd {% id %}
bitAnd -> bitAnd "&" equality {% binary %} | equality {% id %}
equality -> equality ("==" | "!=") relational {% (d) => binary([d[0], d[1][0], d[2]]) %}
  | relational {% id %}
relational -> relational ("<" | ">" | "<=" | ">=") shift {% (d) => binary([d[0], d[1][0], d[2]]) %}
  | relational "instanceof" type {% (d) => node("InstanceOf", { expression: d[0], type: d[2] }, d) %}
  | shift {% id %}
shift -> shift "<<" additive {% binary %}
  | shift ">" ">" additive {% shiftOp(">>") %}
  | shift ">" ">" ">" additive {% shiftOp(">>>") %}
  | additive {% id %}
additive -> additive ("+" | "-") multiplicative {% (d) => binary([d[0], d[1][0], d[2]]) %}
  | multiplicative {% id %}
multiplicative -> multiplicative ("*" | "/" | "%") unary {% (d) => binary([d[0], d[1][0], d[2]]) %}
  | unary {% id %}

unary -> ("+" | "-") unary {% (d) => node("Unary", { op: d[0][0].value, expression: d[1] }, d) %}
  | ("++" | "--") unary {% (d) => node("PreIncrement", { op: d[0][0].value, expression: d[1] }, d) %}
  | unaryNotPlusMinus {% id %}

unaryNotPlusMinus -> ("!" | "~") unary {% (d) => node("Unary", { op: d[0][0].value, expression: d[1] }, d) %}
  | "(" primitiveType dims ")" unary
    {% (d) => node("Cast", { type: { name: d[1], args: [], dims: d[2] }, expression: d[4] }, d) %}
  | "(" classType dims ")" unaryNotPlusMinus
    {% (d) => node("Cast", { type: { ...d[1], dims: d[2] }, expression: d[4] }, d) %}
  | postfix {% id %}

postfix -> postfix ("++" | "--") {% (d) => node("Postfix", { op: d[1][0].value, expression: d[0] }, d) %}
  | primary {% id %}

primary -> primaryNoNewArray {% id %}
  | arrayCreation {% id %}

primaryNoNewArray -> literal {% id %}
  | "this" {% (d) => node("This", {}, d) %}
  | "(" expression ")" {% (d) => d[1] %}
  | "new" classType arguments classBody:?
    {% (d) => node("New", { type: d[1], args: d[2], body: d[3] ?? undefined }, d) %}
  | %identifier {% (d) => ({ kind: "Name", name: d[0].value, line: d[0].line }) %}
  | %identifier arguments {% (d) => ({ kind: "Call", target: undefined, name: d[0].value, args: d[1], line: d[0].line }) %}
  | primaryNoNewArray "." identifier {% (d) => node("FieldAccess", { target: d[0], name: d[2] }, d) %}
  | primaryNoNewArray "." identifier arguments
    {% (d) => node("Call", { target: d[0], name: d[2], args: d[3] }, d) %}
  | "super" "." identifier arguments
    {% (d) => node("Call", { target: { kind: "Super", line: d[0].line }, name: d[2], args: d[3] }, d) %}
  | "super" "." identifier
    {% (d) => node("FieldAccess", { target: { kind: "Super", line: d[0].line }, name: d[2] }, d) %}
  | ("this" | "super") arguments
    {% (d) => node("ConstructorCall", { isSuper: d[0][0].value === "super", args: d[1] }, d) %}
  | primaryNoNewArray "[" expression "]" {% (d) => node("Index", { array: d[0], index: d[2] }, d) %}
  | primaryNoNewArray "::" identifier {% (d) => node("MethodRef", { target: d[0], name: d[2] }, d) %}
  | primaryNoNewArray "::" "new" {% (d) => node("MethodRef", { target: d[0], name: "new" }, d) %}
  | "this" "::" identifier {% (d) => node("MethodRef", { target: { kind: "This", line: d[0].line }, name: d[2] }, d) %}
  | primaryNoNewArray "." "this"
    {% (d, _, reject) => (d[0].kind === "Name" ? node("This", { qualifier: d[0].name }, d) : reject) %}
  | primaryNoNewArray "." "super" "." identifier arguments
    {% (d, _, reject) => (d[0].kind === "Name"
      ? node("Call", { target: { kind: "Super", qualifier: d[0].name, line: d[2].line }, name: d[4], args: d[5] }, d)
      : reject) %}
  | nonArrayType dimsNonEmpty "." "class" {% (d) => node("ClassLiteral", { type: d[0] }, d) %}
  | primitiveType "." "class" {% (d) => node("ClassLiteral", { type: { name: d[0], args: [], dims: 0 } }, d) %}
  | primaryNoNewArray "." "class"
    {% (d, _, reject) => (d[0].kind === "Name" ? node("ClassLiteral", { type: { name: d[0].name, args: [], dims: 0 } }, d) : reject) %}

dimsNonEmpty -> ("[" "]"):+ {% (d) => d[0].length %}

arrayCreation -> "new" nonArrayType ("[" expression "]"):+ dims
    {% (d) => node("NewArray", { type: d[1], sizes: d[2].map((x) => x[1]), extraDims: d[3], init: undefined }, d) %}
  | "new" nonArrayType dimsNonEmpty arrayInit
    {% (d) => node("NewArray", { type: d[1], sizes: [], extraDims: d[2], init: d[3] }, d) %}

arguments -> "(" ")" {% () => [] %}
  | "(" expression ("," expression):* ")" {% (d) => list(d[1], d[2]) %}

literal -> %intLit {% (d) => numberLiteral(d[0], 10, 0) %}
  | %hexLit {% (d) => numberLiteral(d[0], 16, 2) %}
  | %binLit {% (d) => numberLiteral(d[0], 2, 2) %}
  | %floatLit {% (d) => floatLiteral(d[0]) %}
  | %charLit {% (d) => ({ kind: "Literal", line: d[0].line, type: "char", value: unescape(d[0].value.slice(1, -1)) }) %}
  | %stringLit {% (d) => ({ kind: "Literal", line: d[0].line, type: "String", value: unescape(d[0].value.slice(1, -1)) }) %}
  | ("true" | "false") {% (d) => ({ kind: "Literal", line: d[0][0].line, type: "boolean", value: d[0][0].value === "true" }) %}
  | "null" {% (d) => ({ kind: "Literal", line: d[0].line, type: "null", value: null }) %}
