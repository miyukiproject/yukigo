# Functional Inspections

| Inspection                        | Meaning
|-----------------------------------|------------------------------------------------------
| `UsesAnonymousVariable`           | is the wildcard pattern `_` used?
| `UsesComposition`                 | is the composition operator used?
| `UsesComprehension`               | is the functional for/do/list comprehension used?
| `UsesGuards`                      | the function has a guarded body?
| `UsesLambda`                      | is there a lambda in the body?
| `UsesOtherwise`                   | is the `otherwise` keyword/guard used?
| `UsesPatternMatching`             | is pattern matching used?
| `UsesYield`                       | is an expression yielded within a comprehension?

> The analyzer knows each inspection by one name, Mulang's current one. Mulang's older names (V0 `Has*` inspections such as `HasBinding`, `HasUsage` or `HasLambda`, renamed ones such as `UsesArithmetic`, and second names such as `Inherits`) are translated by `MulangAdapter`, as Mulang's own gem does.

## Code Smells

| Inspection                        | Meaning
|-----------------------------------|------------------------------------------------------
| `HasRedundantGuards`              | the function has redundant or unnecessary guards?
| `HasRedundantLambda`              | the function has a redundant lambda expression?
| `HasRedundantParameter`           | the function has an unused or redundant parameter?
| `ShouldUseOtherwise`              | a boolean guard should use `otherwise` instead of `True`?