# Yukigo Java Parser

A subset of Java as a [yukigo](https://github.com/miyukiproject/yukigo) language: a parser, a prelude of `java.lang` and `java.util` written mostly in Java, natives, and JUnit tests. It is meant for intro programming courses: it checks and runs students' classes and their JUnit tests, and gives the analyzer the program's structure.

The parser uses [nearley.js](https://nearley.js.org/) and [moo](https://github.com/no-context/moo). It lowers Java to yukigo's AST, using the classes' static types where Java's semantics need them (overloads, numeric types, string conversion).

## Installation

```bash
npm install yukigo yukigo-java-parser
```

## Usage

The package exports `java`, a yukigo `LanguageDefinition`. Parse the student's program, then parse the tests against it with `{ program }`, so the test classes are typed against the program's classes.

```ts
import { Analyzer, Interpreter, Tester } from "yukigo";
import { java } from "yukigo-java-parser";

const program = java.syntax.parse(`
public class Contador {
  private int valor = 0;
  public void incrementar() { valor++; }
  public int getValor() { return valor; }
}
`);

const tests = java.syntax.parse(`
import org.junit.jupiter.api.*;
import static org.junit.jupiter.api.Assertions.*;

public class ContadorTest {
  @Test
  void empiezaEnCero() { assertEquals(0, new Contador().getValor()); }

  @Test
  void incrementa() {
    Contador c = new Contador();
    c.incrementar();
    assertEquals(1, c.getValor());
  }
}
`, { program });

// Run the tests: ContadorTest → empiezaEnCero passed, incrementa passed
const reports = new Tester(java, [...program, ...tests]).test(tests);

// Evaluate an expression in the program: 41
new Interpreter(java, program).evaluate(java.syntax.parseExpression("new Contador().getValor() + 41", { program }));

// Inspect the program's structure
new Analyzer().analyze(program, [{ inspection: "DeclaresClass", args: ["Contador"], expected: true }]);
```

`new Interpreter(java, program).run()` runs `public static void main(String[] args)`. `System.out.println` writes to Node's standard output, or to the console in a browser.

As Mulang's Java does, each method and field also gets a type signature (`area :: () -> double`, `figura :: Figura`), and an interface's abstract method is its signature alone. The analyzer's inspections on types and overloads read them, such as `UsesStaticPolymorphism`, `UsesStaticMethodOverload` and `TypesParameterAs`; the interpreter skips them.

Each `parse` types its code against the prelude's classes, plus those of `context.program` when it is given. A class from an unrelated `parse` is not seen.

### Errors

- `JavaSyntaxError`: the code does not parse.
- `JavaUnsupported`: the code is valid Java but outside the subset (see [Limitations](#limitations)). The message names the construct and the line.
- At run time, Java exceptions are values of the prelude's exception classes. They can be caught by type, and a test that throws one fails with the exception's text. Errors of the core, such as a stack overflow or a division by zero, become the matching Java exception (`StackOverflowError`, `ArithmeticException`).

## Features

| Area | Supported |
|---|---|
| Declarations | classes, interfaces (abstract, `default` and `static` methods), `abstract` classes and methods, fields with initializers, `final`, `static` fields and methods, static and instance initializer blocks, static nested, inner, local and anonymous classes |
| Enums | constants with arguments and bodies, fields, methods and constructors, `values()`, `valueOf`, `name()`, `ordinal()`, `compareTo`, `switch` over an enum |
| Constructors | overloading, `this(...)`, `super(...)`, implicit `super()`, the default constructor, Java's field initialization order |
| Objects | `new`, `this`, `Outer.this`, `super.m()`, `I.super.m()`, dynamic dispatch (a class method wins over an interface default), overloading by parameter types, varargs, `instanceof`, reference casts with `ClassCastException`, `NullPointerException` |
| Types | `int`, `long` (64-bit), `short`, `byte`, `char`, `double`, `float` (32-bit), `boolean`, `String`, boxed types, arrays (multi-dimensional too), `var`, generic classes and methods (type arguments are erased, and substituted for static typing) |
| Arithmetic | wrap-around per integer width, integer `/` and `%`, `ArithmeticException` on `/ by zero`, numeric promotion, primitive casts (truncation and saturation), compound assignment with its implicit cast, `++`/`--`, bitwise and shift operators |
| Strings | `+` with Java's text for each type (`1.0`, `1.0E10`, a `float` 0.3 as `0.3`, `null`), the common `String` methods, `StringBuilder`, `==` on strings by reference |
| Statements | `if`, `?:`, `while`, `do`, `for`, enhanced `for` over arrays and any `Iterable`, `break` and `continue` with labels, `switch` on `int`, `char`, `String` and enums, with fallthrough, block scope, `return`, `throw` |
| Exceptions | `try`/`catch`/`finally`, multi-catch, catch by supertype, custom exception classes, the `java.lang` hierarchy, `StackOverflowError` |
| Lambdas | lambdas (with typed parameters too) and method references (`C::m`, `x::m`, `this::m`, `C::new`) wherever a target type is known: a declaration, an assignment, a `return`, or a parameter of the chosen overload. They capture effectively final locals and the enclosing instance |
| `java.lang` | `Object` (`equals`, `hashCode`, `toString`), `String`, `StringBuilder`, `Math`, `Integer`, `Long`, `Double`, `Character`, `Boolean`, `Enum`, `Comparable`, `System.out.println`/`print` |
| `java.util` | `Iterable`, `Iterator`, `Collection`, `List`, `Set`, `Map`, `Map.Entry`, `ArrayList`, `HashSet`, `HashMap` (elements and keys compared with `equals`), `forEach`, `removeIf`, `replaceAll`, `sort`, `subList`, `merge`, `computeIfAbsent`, `Collections` (`sort`, `reverse`, `max`, `min`), `Arrays` (`asList`, `toString`, `sort`) |
| `java.util.function` | `Function`, `BiFunction`, `Supplier`, `Consumer`, `BiConsumer`, `Predicate`, `BiPredicate`, `UnaryOperator`, `BinaryOperator`, `Runnable`, the `Int`/`ToInt`/`ToDouble` variants, and `Comparator` (`comparing`, `comparingInt`, `thenComparing`, `reversed`, `naturalOrder`, `reverseOrder`), default and static methods included |
| Tests | JUnit 4 and 5: `@Test`, `@BeforeEach`/`@Before`, `@AfterEach`/`@After`, `assertEquals` (with a delta too), `assertNotEquals`, `assertTrue`, `assertFalse`, `assertNull`, `assertNotNull`, `assertSame`, `assertNotSame`, `assertThrows` (checks the exception's type), `assertDoesNotThrow`, `fail` |
| Ignored | `package`, `import`, access modifiers, annotations other than the JUnit ones |

## Limitations

This is an interpreter for the Java that intro courses write, not a JVM. These are rejected with `JavaUnsupported`:

- lambdas and method references with no target type: passed as `Object`, or in an expression parsed on its own with `parseExpression`;
- class literals (`Foo.class`) outside `assertThrows`;
- streams (`list.stream()...`).

These are missing, and a program that uses them fails or behaves differently:

- **The library** covers the classes listed above only. There is no `Scanner`, files, dates, `Optional`, `LinkedList`, `TreeMap`, `Iterator.remove`, `String.format`, `Thread`, or reflection.
- **Generics are erased.** There are no bounds checks, and a cast to a type parameter checks nothing.
- **There is no compile-time type checking.** A type error that `javac` would reject is found at run time, or not at all.
- **Collections are lists underneath.** `HashMap` and `HashSet` look up keys with `equals` in linear time, keep insertion order, and ignore `hashCode`.
- **Lifted classes and captures.** In a local or anonymous class, field initializers run before the captured locals are stored, so an initializer that reads a captured local sees `null`.
- **No concurrency.** `synchronized`, `volatile` and threads are not supported.
- **Speed.** Programs run on a tree-walking interpreter in JavaScript. A recursive `fib(20)` takes about a second.

## Development

```bash
npm run build   # nearleyc, tsc and esbuild
npm test        # mocha
```

The prelude is Java source in `src/prelude/`, lowered by the same parser. Natives, in `src/natives/`, cover only what Java code cannot express: indexed storage for `ArrayList`, number and string conversions, and output.
