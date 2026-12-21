# Toy language

A minimal language for **conformance fixtures of the interpreter core**. It has no semantics of its own: each form maps onto one yukigo AST node, so a toy fixture tests the core and never a parser's decisions. See `docs/design/language-agnostic-roadmap.md` §7.

Fixtures live in `fixtures/toy/`, one file per area. Each fixture can set `config` (`lazyLoading`, `mutability`, `outputMode`, `numericPrecision`, `numbers`) over the toy defaults (`mutability: true`, `lazyLoading: false`), so the same program can be checked under different policies.

## Syntax

S-expressions. `;` starts a comment. Atoms are numbers (`1`, `-2.5`), strings (`"text"`, with `\n`, `\t`, `\"`, `\\`), `true`, `false`, `nil`, `self`, and any other symbol, which becomes a `SymbolPrimitive`. Inside a logic form (`rule` bodies, `unify`, `is`, `findall`, `either` and `term`), a symbol that starts with an uppercase letter or `_` is a `LogicVariable`, as in Prolog, and `_` alone a `WildcardPattern`.

## Forms

| Form | AST |
| --- | --- |
| `(seq e...)` | `Sequence` |
| `(block e...)` | `Sequence` with `opensScope`: what it declares ends with it |
| `(main body...)` | `EntryPoint` named `main`, which `Interpreter.run` runs |
| `(import M [:as A] [:only (names)] [:qualified])` | `Import`; the fixture's `modules` lists what each module exports |
| `(fun name (params...) body...)` | `Function` with one `Equation`, answering its last expression (its `returnExpr`) |
| `(fun-cases name ((params...) body...)...)` | `Function` with one `Equation` per case, each answering its last expression |
| `(default name e)`, `(rest name)` in a parameter list | `DefaultPattern` (a `VariablePattern` with a default) and, last, `RestPattern` |
| `(pat C p...)`, `(typed T p)` in a parameter list (`_` inside them is a `WildcardPattern`) | `ConstructorPattern`, `TypePattern` on a `SimpleType` |
| `(proc name (params...) body...)` | `Function` whose body answers the unit value unless it returns |
| `(native-fun name (params...) ["key"])` | `Function` with one `Equation` whose body is a `NativeBody` (with `key` as its `name`) |
| `(lambda (params...) body...)` | `Lambda` |
| `(call name args...)` | `Call` |
| `(var name e)` | `Variable` |
| `(const name e)` | `Variable` with `constant` |
| `(set name e)` | `Assignment` |
| `(assign name e)` | `AssignOperation`: an assignment used as an expression, which answers the value |
| `(if cond then [else])` | `If` (else defaults to an empty `Sequence`) |
| `(while [:label l] cond body...)` | `While` |
| `(repeat [:label l] n body...)` | `Repeat` |
| `(for-loop [:label l] init cond update body...)` | `ForLoop` |
| `(for [:label l] ((in x xs) guard...) body...)` | `For`, with a `Generator` per `in` |
| `(switch [:fallthrough] [:label l] value (case v body...)... [(default body...)])` | `Switch` |
| `(break [:label l] [value])`, `(continue [:label l])` | `Break`, `Continue` |
| `(return [e])` | `Return` |
| `(raise e)` | `Raise` |
| `(try body (catch name handler...)... [(finally body...)])` | `Try`, `Catch` with a `VariablePattern` |
| `(catch (name Type) handler...)` inside `try` | `Catch` with a `TypePattern` on a `SimpleType` |
| `(object name [:extends super] [:includes (mixin...)] members...)` | `Object` |
| `(class name [:extends super] [:includes (mixin...)] [:implements (i...)] members...)` | `Class` (`includes` in lookup order; `:implements` fills `implementsNodes`, for inspections) |
| `(interface name [:extends (i...)] members...)` | `Interface` |
| `(abstract-method name (params...))` | `Method` with `isAbstract` and an empty body |
| `(field [:private\|:protected] name [e])` | `Attribute`, with its visibility |
| `(get e name)` | `FieldAccess`: a field of any object, or a method of it bound to it; `(assign (get e name) v)` assigns it |
| `(const-field name [e])` | `Attribute` with `constant` |
| `(static-field [:private\|:protected] name [e])`, `(const-static-field name [e])` | `Attribute` with `isStatic`: a field of the class itself |
| `(method [:private\|:protected] name (params...) body...)` | `Method` with one `Equation`, answering its last expression, with its visibility |
| `(proc-method name (params...) body...)` | `Method` whose body answers the unit value unless it returns |
| `(native-method name (params...) ["key"])` | `Method` with a `NativeBody`, as `native-fun` |
| `(static-method name (params...) body...)` | `Method` with `isStatic`: a class-side method |
| `(constructor (params...) body...)` | `ObjectConstructor` with one `Equation` |
| `(super args...)` inside a method or constructor | `Super`: the same method, or constructor, of the parent |
| `(send receiver selector args...)` | `Send` |
| `super`, as the receiver of `send` | `Super` |
| `(new class args...)` | `New` (positional arguments, and `arg` for named ones) |
| `(new class :in e args...)` | `New` with `qualifier`: a member class of the class or object `e` |
| `(inner-class name ...)` among a class's members | `Class` with `inner`; a plain `class` there is a static member class |
| `(outer-self [C])` | `OuterSelf`: the enclosing instance (of class `C`) |
| `:signature "s"` in `method`, `static-method`, `constructor`, `super`, `send` and `new` | the node's `signature`: the overload it declares or calls |
| `(arg name e)` | `NamedArgument` |
| `(data T (C field...)...)` | `Record` with a `Constructor` per list; a field is a name, or `_` for a positional one |
| `(make C (field e)...)` | `DataExpression` |
| `(update e (field e)...)` | `RecordUpdate` |
| `(list e...)` | `ListPrimitive` |
| `(tuple e...)` | `TupleExpression` |
| `(char "c")` | `CharPrimitive` |
| `(++ a b)` | `StringOperation("Concat")`: string concatenation |
| `(size e)` | `ListUnaryOperation("Size")` |
| `(num T n)` | `NumberPrimitive` of the declared numeric type `T` |
| `(set-of e…)` | `SetPrimitive`: the values without duplicates; the natives `set-add`, `set-has` and `set-remove` |
| `(map-of (k v)…)` | `MapPrimitive`; the natives `map-put`, `map-get`, `map-remove` and `map-keys` |
| `(cast T e)` | `TypeCast` of `e` to the type `T`; the fixture option `casts` gives the core's `numericCast` |
| `(quot a b)`, `(rem a b)` or `(% a b)`, `(div a b)`, `(mod a b)` | `Quotient`, `Remainder`, `FloorDivide`, `Modulo` |
| `(bit-and a b)`, `(bit-or a b)`, `(bit-xor a b)`, `(<< a b)`, `(>> a b)`, `(>>> a b)`, `(bit-not a)` | `BitwiseBinaryOperation`, `BitwiseUnaryOperation` |
| `(cons head tail)` | `ConsExpression` |
| `(range start [end])` | `RangeExpression` (no end: infinite) |
| `(fact name args...)` | `Fact` (a symbol is a `VariablePattern`, anything else a `LiteralPattern`) |
| `(rule name (params...) goals...)` | `Rule` with one `Equation` |
| `(native-rule name (params...))` | `Rule` whose `Equation` has a `NativeBody` named `name/arity` (natives `half/2`, `digit/1`) |
| `(exist name args...)` | `Exist` (a goal; arguments as in `fact`, plus `(list p...)` for a `ListPattern`) |
| `(unify a b)` | `LogicConstraint` + `UnifyOperation` |
| `(disunify a b)` | `LogicConstraint` + `UnifyOperation("NotUnify")` |
| `(identical a b)` `(variant a b)` | `LogicConstraint` + `ComparisonOperation` (`Same`, `Similar`): compares terms |
| `(either goal...)` | `Disjunction` (an alternative of several goals is a `(seq ...)`) |
| `(cut)` | `Cut` |
| `(atom name)` | `AtomPrimitive` (also as a `fact` or `exist` argument) |
| `(term f args...)` | `FunctorExpression`; as a `fact` or `exist` argument, a `FunctorPattern` |
| `(is a e)` | `LogicConstraint` + `AssignOperation` |
| `(findall template goal bag)` | `Findall` (template and bag as `fact` arguments) |
| `(+ a b)` `-` `*` `/` `%` `**` | `ArithmeticBinaryOperation` |
| `(== a b)` `!=` `===` `!==` `<` `<=` `>` `>=` | `ComparisonOperation` (`==` is `Equal`, `===` is `Same`) |
| `(and a b)` `(or a b)` | `LogicalBinaryOperation` |
| `(not e)` | `LogicalUnaryOperation` |
| `(test "name" body...)` | `Test` |
| `(group "name" [(setup e...)] body...)` | `TestGroup`, with `setup` run before each of its tests |
| `(assert-equals expected actual)` | `Assert` + `Equality` |
| `(assert-true e)` | `Assert` + `Truth` |
| `(assert-throws e ["message part"] [:type T])` | `Assert` + `Failure`, with a `TypePattern` for `:type` |

A new form is added when a fixture needs an AST node that has none yet. It must stay a direct mapping onto one node: anything that needs interpretation belongs in the core.
