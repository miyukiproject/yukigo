@{% 
const { 
    NumberPrimitive, 
    BooleanPrimitive,
    StringPrimitive, 
    Rule, 
    Fact, 
    Query,
    ListPrimitive,
    ConsExpression,
    ArithmeticBinaryOperation,
    ArithmeticUnaryOperation,
    ComparisonOperation,
    Exist, 
    Not, 
    Findall, 
    Sequence,
    UnguardedBody,
    Equation,
    If,
    Call,
    Forall, 
    SymbolPrimitive, 
    AssignOperation,
    UnifyOperation,
    VariablePattern, 
    FunctorPattern, 
    ConsPattern, 
    ListPattern, 
    LogicConstraint,
    LiteralPattern,
    WildcardPattern,
    TuplePattern,
    Test,
    Assert,
    Truth,
    Disjunction,
    Cut,
    LogicVariable,
    AtomPrimitive,
    FunctorExpression
} = require("yukigo-ast")

const { PrologLexer } = require("./lexer.js")

const asSequence = (d) => {
    if (d instanceof Sequence) return d;
    if (Array.isArray(d)) return d.length === 1 ? d[0] : new Sequence(d);
    return new Sequence([d]);
};

// A number literal: a float when written with a point or an exponent, an
// integer otherwise, with its digits kept for integers past 2^53.
const numberLiteral = (text, negative = false) => {
    const signed = negative ? "-" + text : text;
    const real = /^[0-9]+[.eE]/.test(text);
    const big = /^-?[0-9]+$/.test(signed) && !Number.isSafeInteger(Number(signed));
    return new NumberPrimitive(Number(signed), undefined, big ? { real, text: signed } : { real });
};

// A term built by an operator: `1 + 2` in a term position is the term +(1, 2).
const operatorTerm = (name, args) => new FunctorExpression(new SymbolPrimitive(name), args);

// The list or cons expression of heads and an optional tail.
const consOf = (heads, tail) => heads.reduceRight((rest, head) => new ConsExpression(head, rest), tail);

const failGoal = () => new Exist(new SymbolPrimitive("fail"), []);

// The goals of a body from its disjuncts, each a conjunction or an
// if-then (`C -> T`). `;` binds looser than `->`: `C -> T ; E` is an
// if-then-else, and an if-then with no else fails when C does.
const foldDisjuncts = (disjuncts) => {
    const [first, ...rest] = disjuncts;
    if (rest.length === 0) {
        return first.condition
            ? [new If(asSequence(first.condition), asSequence(first.then), failGoal())]
            : first.goals;
    }
    const others = asSequence(foldDisjuncts(rest));
    if (first.condition) {
        return [new If(asSequence(first.condition), asSequence(first.then), others)];
    }
    const alternatives = others instanceof Disjunction ? others.alternatives : [others];
    return [new Disjunction([asSequence(first.goals), ...alternatives])];
};

%}
@lexer PrologLexer

program -> _ (clause _):* {% (d) => d[1].map(x => x[0]).filter(x => x !== null).flat(Infinity) %}

clause -> (fact | rule | query | test_rule) {% (d) => d[0][0] %}

fact -> any_atom arguments:? _ %period {% (d) => new Fact(d[0], d[1] ?? []) %}

rule -> any_atom equation _ %period {% (d) => new Rule(d[0], [d[1]]) %}

test_rule -> %testKeyword %lparen _ structural_literal test_args:? _ %rparen _ (%colonDash | %colon) _ body _ %period {% (d) => new Test(d[3], new Sequence(d[10]), d[4] ? [d[4]] : []) %}

test_args -> _ %comma _ pattern {% (d) => d[3] %}

equation -> arguments:? _ %colonDash _ body {% (d) => new Equation(d[0] || [], new UnguardedBody(new Sequence(d[4])))%}

query -> %queryOp _ body _ %period {% (d) => new Query(d[2]) %}

body -> disjunct (_ %semicolon _ disjunct):* {% (d) => foldDisjuncts([d[0], ...d[1].map(x => x[3])]) %}

disjunct ->
    conjunction {% (d) => ({ goals: d[0] }) %}
    | conjunction _ "->" _ conjunction {% (d) => ({ condition: d[0], then: d[4] }) %}

conjunction -> expression (_ %comma _ expression):* {% (d) => [d[0], ...d[1].map(x => x[3])] %}

expression -> 
    (forall | findall | unification | assignment | comparison | not | exist | assertion) {% (d) => d[0][0] %}
    | %cut {% () => new Cut() %}
    | "(" _ body _ ")" {% (d) => asSequence(d[2]) %}

forall -> %forallRule "(" _ expression _ %comma _ expression _ ")" {% (d) => new Forall(d[3], d[7]) %}

findall -> %findallRule "(" _ pattern _ %comma _ expression _ %comma _ pattern _ ")" {% (d) => new Findall(d[3], d[7], d[11]) %}

not -> 
    "not" "(" _ expression _ ")" {% (d) => new Not(asSequence(d[3])) %}
    | "\\+" _ expression {% (d) => new Not(d[2]) %}

exist -> 
    "call" %lparen _ pattern_list _ %rparen {% (d) => {
        const [callee, ...rest] = d[3]
        return new Call(callee.name, rest)
    } %}
    | any_atom arguments:? {% (d, l, reject) => {
        const val = d[0].value; 
        if (["not", "\\+", "call", "assertion"].includes(val)) return reject;
        return new Exist(d[0], d[1] ?? []) 
    } %}
    | variable_name {% (d) => new Exist(d[0], []) %}
    
assertion -> "assertion" %lparen _ expression _ %rparen {% (d) => 
    new Assert(new BooleanPrimitive(false), new Truth(asSequence(d[3]))) 
%}

assignment -> 
    term _ "is" _ addition {% (d) => 
        new LogicConstraint(new AssignOperation("Assign", d[0], d[4])) 
    %}

unification -> term _ "=" _ term {% (d) => new LogicConstraint(new UnifyOperation("Unify", d[0], d[4])) %}

comparison -> 
    addition _ arithmetic_comparison_op _ addition {% (d) => 
        new LogicConstraint(new ComparisonOperation(d[2], d[0], d[4])) 
    %}
    | term _ term_comparison_op _ term {% (d) => 
        new LogicConstraint(new ComparisonOperation(d[2], d[0], d[4])) 
    %}
    | term _ "\\=" _ term {% (d) => new LogicConstraint(new UnifyOperation("NotUnify", d[0], d[4])) %}

# Terms: what unification and the term comparisons take. An operator builds a
# term here; only `is` and the arithmetic comparisons evaluate one.
term -> term_add {% id %}

term_add ->
    term_add _ "+" _ term_mul {% (d) => operatorTerm("+", [d[0], d[4]]) %}
    | term_add _ "-" _ term_mul {% (d) => operatorTerm("-", [d[0], d[4]]) %}
    | term_mul {% id %}

term_mul ->
    term_mul _ "*" _ term_primary {% (d) => operatorTerm("*", [d[0], d[4]]) %}
    | term_mul _ "/" _ term_primary {% (d) => operatorTerm("/", [d[0], d[4]]) %}
    | term_mul _ "//" _ term_primary {% (d) => operatorTerm("//", [d[0], d[4]]) %}
    | term_mul _ "mod" _ term_primary {% (d) => operatorTerm("mod", [d[0], d[4]]) %}
    | term_mul _ "rem" _ term_primary {% (d) => operatorTerm("rem", [d[0], d[4]]) %}
    | term_mul _ "div" _ term_primary {% (d) => operatorTerm("div", [d[0], d[4]]) %}
    | term_primary {% id %}

term_primary ->
    variable {% id %}
    | %wildcard {% () => new WildcardPattern() %}
    | atom_literal {% id %}
    | %number {% (d) => numberLiteral(d[0].value) %}
    | %string {% (d) => new StringPrimitive(d[0].value) %}
    | "-" _ %number {% (d) => numberLiteral(d[2].value, true) %}
    | "-" _ term_primary {% (d, l, reject) => d[2] instanceof NumberPrimitive ? reject : operatorTerm("-", [d[2]]) %}
    | strict_atom term_arguments {% (d) => new FunctorExpression(d[0], d[1]) %}
    | "[" _ term_list:? _ "]" {% (d) => new ListPrimitive(d[2] || []) %}
    | "[" _ term_list _ %consOp _ term _ "]" {% (d) => consOf(d[2], d[6]) %}
    | "(" _ term _ ")" {% (d) => d[2] %}

term_arguments -> %lparen _ term_list _ %rparen {% (d) => d[2] %}

term_list -> term (_ %comma _ term):* {% (d) => [d[0], ...d[1].map(x => x[3])] %}

addition ->
    addition _ "+" _ multiplication {% (d) => new ArithmeticBinaryOperation("Plus", d[0], d[4]) %}
    | addition _ "-" _ multiplication {% (d) => new ArithmeticBinaryOperation("Minus", d[0], d[4]) %}
    | multiplication {% id %}

multiplication ->
    multiplication _ "*" _ primary {% (d) => new ArithmeticBinaryOperation("Multiply", d[0], d[4]) %}
    | multiplication _ "/" _ primary {% (d) => new ArithmeticBinaryOperation("Divide", d[0], d[4]) %}
    | multiplication _ "//" _ primary {% (d) => new ArithmeticBinaryOperation("Quotient", d[0], d[4]) %}
    | multiplication _ "mod" _ primary {% (d) => new ArithmeticBinaryOperation("Modulo", d[0], d[4]) %}
    | multiplication _ "rem" _ primary {% (d) => new ArithmeticBinaryOperation("Remainder", d[0], d[4]) %}
    | multiplication _ "div" _ primary {% (d) => new ArithmeticBinaryOperation("FloorDivide", d[0], d[4]) %}
    | primary {% id %}

primary -> 
    arithmetic_literal {% id %}
    | variable {% id %}
    | %wildcard {% () => new WildcardPattern() %}
    | "-" _ primary {% (d) => new ArithmeticUnaryOperation("Negation", d[2]) %}
    | strict_atom arguments  {% (d, l, reject) => {
        const val = d[0].value;
        if (["abs", "round", "sqrt", "max", "assertion"].includes(val)) return reject;
        return new Exist(d[0], d[1] ?? [])
    } %}
    | primitiveOperation  {% id %}
    | cons_expr  {% id %}
    | list_expr {% id %}
    | "(" _ addition _ ")"  {% d => d[2] %}

list_expr -> "[" _ primary_list:? _ "]" {% (d) => new ListPrimitive(d[2] || []) %}

cons_expr -> "[" _ primary_list _ %consOp _ addition _ "]" {% (d) => {
    const heads = d[2];
    const tail = d[6];
    let current = tail;
    for (let i = heads.length - 1; i >= 0; i--) {
        current = new ConsExpression(heads[i], current);
    }
    return current;
} %}

primitiveOperation -> 
    "round" __ addition {% d => new ArithmeticUnaryOperation("Round", d[2]) %}
    | "abs" __ addition {% d => new ArithmeticUnaryOperation("Absolute", d[2]) %}
    | "sqrt" __ addition {% d => new ArithmeticUnaryOperation("Sqrt", d[2]) %}
    | "max" "(" _ addition _ "," _ addition _ ")" {% d => new ArithmeticBinaryOperation("Max", d[3], d[7]) %}

primitiveArguments -> %lparen _ primary_list _ %rparen {% (d) => d[2] %}
primary_list -> addition (_ %comma _ addition):* {% (d) => [d[0], ...d[1].map(x => x[3])] %}

arguments -> %lparen _ pattern_list _ %rparen {% (d) => d[2] %}

pattern_list -> pattern (_ %comma _ pattern):* {% (d) => [d[0], ...d[1].map(x => x[3])] %}

pattern -> 
    infix_pattern {% id %}
    | primary_pattern {% id %}

primary_pattern ->
    variable_name {% (d) => new VariablePattern(d[0]) %}
    | structural_literal {% (d) => new LiteralPattern(d[0]) %}
    | %wildcard {% (d) => new WildcardPattern() %}
    | any_atom arguments {% (d) => new FunctorPattern(d[0], d[1]) %}
    | "(" _ pattern_list _ ")" {% (d) => new TuplePattern(d[2]) %}
    | "[" _ pattern_list _ %consOp _ pattern _ "]" {% (d) => {
        const heads = d[2];
        const tail = d[6];
        let current = tail;
        for (let i = heads.length - 1; i >= 0; i--) {
            current = new ConsPattern(heads[i], current);
        }
        return current;
    } %}
    | "[" _ pattern_list:? _ "]"  {% (d) => new ListPattern(d[2] ? d[2] : []) %}

infix_pattern -> primary_pattern _ any_atom _ pattern {% (d) => new FunctorPattern(d[2], [d[0], d[4]]) %}

variable_name -> %variable {% (d) => new SymbolPrimitive(d[0].value) %}

variable -> variable_name {% (d) => new LogicVariable(d[0]) %}

# An atom as a value: `foo` or `'foo bar'`.
atom_literal ->
    %atom {% (d) => new AtomPrimitive(d[0].value) %}
    | %quotedAtom {% (d) => new AtomPrimitive(d[0].value) %}

strict_atom -> %atom {% (d) => new SymbolPrimitive(d[0].value) %}
             | %primitiveOperator {% (d) => new SymbolPrimitive(d[0].value) %}

any_atom -> strict_atom {% id %}
          | (%op | %comparisonOp) {% (d) => new SymbolPrimitive(d[0][0].value) %}

arithmetic_literal -> 
    atom_literal {% id %}
    | %number {% (d) => numberLiteral(d[0].value) %}
    | %string {% (d) => new StringPrimitive(d[0].value) %}

structural_literal -> 
    atom_literal {% id %}
    | %primitiveOperator {% (d) => new AtomPrimitive(d[0].value) %}
    | (%op | %comparisonOp) {% (d) => new AtomPrimitive(d[0][0].value) %}
    | %number {% (d) => numberLiteral(d[0].value) %}
    | %string {% (d) => new StringPrimitive(d[0].value) %}

arithmetic_comparison_op ->
    "=:=" {% d => "Equal" %}
    | "=\\=" {% d => "NotEqual" %}
    | "@<" {% d => "LessThan" %}
    | "@=<" {% d => "LessOrEqualThan" %}
    | "@>" {% d => "GreaterThan" %}
    | "@>=" {% d => "GreaterOrEqualThan" %}
    | "<" {% d => "LessThan" %}
    | "=<" {% d => "LessOrEqualThan" %}
    | ">" {% d => "GreaterThan" %}
    | ">=" {% d => "GreaterOrEqualThan" %}

term_comparison_op ->
    "==" {% d => "Same" %}
    | "\\==" {% d => "NotSame" %}
    | "=@=" {% d => "Similar" %}
    | "\\=@=" {% d => "NotSimilar" %}

_ -> %WS:*
__ -> %WS:?
