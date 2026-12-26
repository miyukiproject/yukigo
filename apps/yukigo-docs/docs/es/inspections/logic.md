# Inspecciones Lógico

| Inspección                        | Significado
|-----------------------------------|------------------------------------------------------
| `DeclaresFact`                    | ¿se declara un hecho lógico dado?
| `DeclaresPredicate`               | ¿se declara una regla o hecho dado?
| `DeclaresRule`                    | ¿se declara una regla lógica dada?
| `UsesFindall`                     | ¿se utiliza la consulta lógica `findall`?
| `UsesForall`                      | ¿se utiliza la consulta lógica `forall`?
| `UsesNot`                         | ¿se utiliza el operador `not`?

> El analizador conoce cada inspección por un solo nombre, el actual de Mulang. Los nombres viejos de Mulang (las inspecciones V0 `Has*`, como `HasBinding`, `HasUsage` o `HasLambda`, las renombradas, como `UsesArithmetic`, y los segundos nombres, como `Inherits`) los traduce `MulangAdapter`, como hace la gema de Mulang.

## Code Smells

| Inspección                        | Significado
|-----------------------------------|------------------------------------------------------
| `HasRedundantReduction`           | ¿se utiliza un operador `is` para unificar individuos que no requieren reducción, como `X is 4`?
| `UsesCut`                         | ¿se utiliza la consulta lógica corte `!`?
| `UsesFail`                        | ¿se utiliza la consulta lógica `fail`?
| `UsesUnificationOperator`         | ¿se utiliza el operador lógico de unificación `=`?
