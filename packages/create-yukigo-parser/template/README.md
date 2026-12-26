# A yukigo parser

This project turns source code into a [yukigo](https://www.npmjs.com/package/yukigo) AST, and describes the language so yukigo can run it.

- `src/grammar.ne`: the grammar, written for [nearley](https://nearley.js.org/). `npm run grammar` compiles it to `src/grammar.ts`.
- `src/lexer.ts`: the tokens, written for [moo](https://github.com/no-context/moo).
- `src/index.ts`: the parser and `language`, the `LanguageDefinition` yukigo runs.

## Using it

```ts
import { Analyzer, Interpreter } from "yukigo";
import { language } from "./src/index.js";

const program = language.syntax.parse("1 + 2");

// Static analysis needs only the AST.
new Analyzer().analyze(program, expectations);

// Running needs the language.
const interpreter = new Interpreter(language, program);
interpreter.evaluate(language.syntax.parseExpression("2 * 3")).toJSON(); // 6
```

## Describing the language

`language` in `src/index.ts` is where the language's traits go:

- `prelude`: the language's library, already parsed, and the natives its functions need;
- `semantics`: `"strict"` or `"lazy"` evaluation, and whether variables can be reassigned;
- `syntax.check` (optional): static checks such as a type checker;
- `errors.toLanguageValue` (optional): how yukigo's errors become values the language can catch.

`npm test` builds the grammar and runs the tests in `tests/`.
