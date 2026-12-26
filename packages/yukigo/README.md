# ❄️ Yukigo
A universal, multi-language, multi-paradigm code analyzer highly inspired in [mulang](https://github.com/mumuki/mulang)

## Components

### **Abstract Semantic Tree:**

This is the intermediate representation of any language. Allows us to analyse the semantics of the code independently of the paradigm or the language.

### **Analyzer:**

The Analyzer is the component that traverses the AST and runs the specified inspections.

### **Interpreter:**

The Interpreter is the component that evaluates provided Expression nodes and returns the resulting runtime value (a `YuValue`). The Tester runs a program's test nodes.

# Usage

## Installation

We will be using Haskell as the target language in this example.

```
npm install yukigo yukigo-haskell-parser
```

or

```
yarn add yukigo yukigo-haskell-parser
```

## Example

A language package exports a `LanguageDefinition` (here `haskell`). Its `syntax.parse` gives the AST of the user's code, without the prelude.

```ts
import { Analyzer } from "yukigo";
import { haskell } from "yukigo-haskell-parser";

const ast = haskell.syntax.parse("doble num = num * 2");
const expectations = [
  { inspection: "Declares", args: ["minimoEntre"], expected: false },
  { inspection: "Declares", args: ["doble"], expected: true },
];

const results = new Analyzer().analyze(ast, expectations);

console.log(results);
// [
//   {
//     rule: { inspection: "Declares", args: ["minimoEntre"], expected: false },
//     passed: true,
//     actual: false,
//   },
//   {
//     rule: { inspection: "Declares", args: ["doble"], expected: true },
//     passed: true,
//     actual: true,
//   },
// ];
```

The interpreter and the tester take the whole definition, plus the program and run options:

```ts
import { Interpreter } from "yukigo";
import { haskell } from "yukigo-haskell-parser";

const program = haskell.syntax.parse("doble num = num * 2");
const value = new Interpreter(haskell, program).evaluate(haskell.syntax.parseExpression("doble 21", { program }));
// 42
```

## Example with Mulang's Inspections (in a YAML file)

The analyzer knows each inspection by one name, Mulang's current one. Mulang's older names (V0 `Has*` inspections such as `HasBinding` or `HasLambda`, renamed ones such as `UsesArithmetic`, and second names such as `Inherits`) are translated by `MulangAdapter`, as Mulang's own gem does.

```ts
import { Analyzer, MulangAdapter } from "yukigo";
import { haskell } from "yukigo-haskell-parser";

const code = `
squareList :: [Int] -> [Int]
squareList xs = map (\\n -> n * n) xs

square :: Int -> Int
square n = n * n

squareList2 :: [Int] -> [Int]
squareList2 = map square
`;

// Assuming the expectations are in a yaml file. Implement a way to load the actual file.
const mulangInspections = `
expectations:
- !ruby/hash:ActiveSupport::HashWithIndifferentAccess
  binding: squareList
  inspection: HasBinding
- !ruby/hash:ActiveSupport::HashWithIndifferentAccess
  binding: squareList
  inspection: HasLambda
- !ruby/hash:ActiveSupport::HashWithIndifferentAccess
  binding: square
  inspection: UsesArithmetic
- !ruby/hash:ActiveSupport::HashWithIndifferentAccess
  binding: doble
  inspection: Not:HasBinding
- !ruby/hash:ActiveSupport::HashWithIndifferentAccess
  binding: square
  inspection: Uses:n
- !ruby/hash:ActiveSupport::HashWithIndifferentAccess
  binding: squareList2
  inspection: Uses:map
`;

const expectations = new MulangAdapter().translateMulangExpectations(mulangInspections);

const ast = haskell.syntax.parse(code);
const results = new Analyzer().analyze(ast, expectations);

console.log(results);
// [
//   {
//     rule: { inspection: "Declares", binding: "*", args: ["squareList"], expected: true, targetSuffix: "named" },
//     passed: true,
//     actual: true,
//   },
//   {
//     rule: { inspection: "UsesLambda", binding: "squareList", args: [], expected: true },
//     passed: true,
//     actual: true,
//   },
//   {
//     rule: { inspection: "UsesMath", binding: "square", args: [], expected: true },
//     passed: true,
//     actual: true,
//   },
//   {
//     rule: { inspection: "Declares", binding: "*", args: ["doble"], expected: false, targetSuffix: "named" },
//     passed: true,
//     actual: false,
//   },
//   {
//     rule: { inspection: "Uses", binding: "square", args: ["n"], expected: true, targetSuffix: "named" },
//     passed: true,
//     actual: true,
//   },
//   {
//     rule: { inspection: "Uses", binding: "squareList2", args: ["map"], expected: true, targetSuffix: "named" },
//     passed: true,
//     actual: true,
//   },
// ];
```

# Relevant tools
- yukigo-ast: A library of AST node definitions and utilities for making yukigo parsers
  
## Tools
- [CLI](https://github.com/noiseArch/yukigo-cli)
- create-yukigo-parser: A scaffolding tool to quickstart a yukigo parser with recommended configuration

## Parsers
- Haskell
- Prolog
- Wollok
- Java

# How to make a parser

A yukigo's parser is a class that implements the interface `YukigoParser` (from `yukigo-ast`), which exposes `parse`, `parseExpression` and an optional `errors` array like this:
```ts
errors?: string[];
parse(code: string, context?: ParseContext): AST;
parseExpression(code: string, context?: ParseContext): Expression;
```

`context.program` is a program the same parser returned, which the code belongs to (tests are parsed with `{ program }`). A parser that does not need it ignores it.

A language package wraps its parser in a `LanguageDefinition` (from `yukigo`): its syntax, its prelude with its natives, its semantics and its error mapping. Consumers pass that object whole to `Interpreter` and `Tester`.

The package `yukigo-ast` has all the current supported AST nodes.
For the grammar, you can use a tool like Jison or Nearley.

Here's a [tutorial](https://miyukiproject.github.io/yukigo/guides/making-a-parser.html) for implementing a small custom language.
