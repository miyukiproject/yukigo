// @ts-ignore
import { makeLexer } from "moo-ignore";
import moo from "moo";
export const PrologLexerConfig = {
  WS: /[ \t]+/,
  wildcard: "_",
  notOperator: { match: ["\\+", "not"] },
  forallRule: "forall",
  findallRule: "findall",
  comment: /%.*|\/\*[\s\S]*?\*\//,
  number:
    /\b(?:[0-9]+(?:\.[0-9]+(?:e[+-]?[0-9]+)?)?|0o[0-7]+|0x[0-9a-fA-F]+|0b[01]+)\b/,
  // A quoted atom ('hello world') is an atom; a double-quoted text is a string.
  quotedAtom: { match: /'(?:[^']|'')*'/, value: (text: string): string => text.slice(1, -1).replace(/''/g, "'") },
  string: { match: /"(?:[^"]|"")*"/, value: (text: string): string => text.slice(1, -1).replace(/""/g, '"') },
  backtick: "`",
  lparen: "(",
  rparen: ")",
  lbracket: "{",
  rbracket: "}",
  lsquare: "[",
  rsquare: "]",
  comma: ",",
  arrow: "->",
  period: ".",
  semicolon: ";",
  colonDash: ":-",
  colon: ":",
  consOp: "|",
  queryOp: "?-",
  cut: "!",
  comparisonOp: /@<|@=<|@>=|@>|<|=<|>=|>|=@=|\\=@=|=:=|=\\=|==|\\==|\\=|=/,
  op: /\/\/|\+|-|\*|\/|~|\^|\?|\$|''|\.\./,
  variable: /[A-Z][a-zA-Z0-9_\u00C0-\u00FF]*/,
  atom: {
    match: /[a-z][a-zA-Z0-9_\u00C0-\u00FF]*/,
    type: moo.keywords({
      primitiveOperator: ["round", "abs", "sqrt", "call", "max", "assertion"],
      testKeyword: ["test"],
    }),
  },
  NL: { match: /\r?\n/, lineBreaks: true },
};

export const PrologLexer = makeLexer(PrologLexerConfig, ["comment", "NL"]);
