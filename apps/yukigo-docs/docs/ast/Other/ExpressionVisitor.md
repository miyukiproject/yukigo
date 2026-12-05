# Interface: ExpressionVisitor\<TReturn\>

## Extends

- `ExpressionCoreVisitor`\<`TReturn`\>.`ExpressionFunctionalVisitor`\<`TReturn`\>.`ExpressionGuardsVisitor`\<`TReturn`\>.`ExpressionLogicVisitor`\<`TReturn`\>.`ExpressionObjectVisitor`\<`TReturn`\>

## Extended by

- [`StrictVisitor`](StrictVisitor.md)

## Type Parameters

| Type Parameter |
| ------ |
| `TReturn` |

## Methods

### visitApplication()

> **visitApplication**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Application`](../Expressions/Application.md) |

#### Returns

`TReturn`

#### Inherited from

`ExpressionFunctionalVisitor.visitApplication`

***

### visitCall()

> **visitCall**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Call`](../Logic/Call.md) |

#### Returns

`TReturn`

#### Inherited from

`ExpressionLogicVisitor.visitCall`

***

### visitCompositionExpression()

> **visitCompositionExpression**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`CompositionExpression`](../Expressions/CompositionExpression.md) |

#### Returns

`TReturn`

#### Inherited from

`ExpressionFunctionalVisitor.visitCompositionExpression`

***

### visitConsExpr()

> **visitConsExpr**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`ConsExpression`](../Expressions/ConsExpression.md) |

#### Returns

`TReturn`

#### Inherited from

`ExpressionCoreVisitor.visitConsExpr`

***

### visitDataExpr()

> **visitDataExpr**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`DataExpression`](../Expressions/DataExpression.md) |

#### Returns

`TReturn`

#### Inherited from

`ExpressionCoreVisitor.visitDataExpr`

***

### visitExist()

> **visitExist**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Exist`](../Logic/Exist.md) |

#### Returns

`TReturn`

#### Inherited from

`ExpressionLogicVisitor.visitExist`

***

### visitFieldExpr()

> **visitFieldExpr**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`FieldExpression`](../Expressions/FieldExpression.md) |

#### Returns

`TReturn`

#### Inherited from

`ExpressionCoreVisitor.visitFieldExpr`

***

### visitFindall()

> **visitFindall**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Findall`](../Logic/Findall.md) |

#### Returns

`TReturn`

#### Inherited from

`ExpressionLogicVisitor.visitFindall`

***

### visitForall()

> **visitForall**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Forall`](../Logic/Forall.md) |

#### Returns

`TReturn`

#### Inherited from

`ExpressionLogicVisitor.visitForall`

***

### visitGenerator()

> **visitGenerator**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Generator`](../Declarations/Generator.md) |

#### Returns

`TReturn`

#### Inherited from

`ExpressionCoreVisitor.visitGenerator`

***

### visitGoal()

> **visitGoal**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Goal`](../Logic/Goal.md) |

#### Returns

`TReturn`

#### Inherited from

`ExpressionLogicVisitor.visitGoal`

***

### visitGuard()

> **visitGuard**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Guard`](Guard.md) |

#### Returns

`TReturn`

#### Inherited from

`ExpressionGuardsVisitor.visitGuard`

***

### visitGuardedExpression()

> **visitGuardedExpression**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`GuardedExpression`](GuardedExpression.md) |

#### Returns

`TReturn`

#### Inherited from

`ExpressionGuardsVisitor.visitGuardedExpression`

***

### visitImplement()

> **visitImplement**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Implement`](../OOP/Implement.md) |

#### Returns

`TReturn`

#### Inherited from

`ExpressionObjectVisitor.visitImplement`

***

### visitLambda()

> **visitLambda**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Lambda`](../Expressions/Lambda.md) |

#### Returns

`TReturn`

#### Inherited from

`ExpressionFunctionalVisitor.visitLambda`

***

### visitLetInExpr()

> **visitLetInExpr**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`LetInExpression`](../Expressions/LetInExpression.md) |

#### Returns

`TReturn`

#### Inherited from

`ExpressionCoreVisitor.visitLetInExpr`

***

### visitListComprehension()

> **visitListComprehension**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`ListComprehension`](../Expressions/ListComprehension.md) |

#### Returns

`TReturn`

#### Inherited from

`ExpressionCoreVisitor.visitListComprehension`

***

### visitNamedArgument()

> **visitNamedArgument**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`NamedArgument`](NamedArgument.md) |

#### Returns

`TReturn`

#### Inherited from

`ExpressionCoreVisitor.visitNamedArgument`

***

### visitNew()

> **visitNew**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`New`](../OOP/New.md) |

#### Returns

`TReturn`

#### Inherited from

`ExpressionObjectVisitor.visitNew`

***

### visitNot()

> **visitNot**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Not`](../Logic/Not.md) |

#### Returns

`TReturn`

#### Inherited from

`ExpressionLogicVisitor.visitNot`

***

### visitOtherwise()

> **visitOtherwise**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Otherwise`](../Declarations/Otherwise.md) |

#### Returns

`TReturn`

#### Inherited from

`ExpressionGuardsVisitor.visitOtherwise`

***

### visitRangeExpression()

> **visitRangeExpression**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`RangeExpression`](../Expressions/RangeExpression.md) |

#### Returns

`TReturn`

#### Inherited from

`ExpressionCoreVisitor.visitRangeExpression`

***

### visitSend()

> **visitSend**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Send`](../OOP/Send.md) |

#### Returns

`TReturn`

#### Inherited from

`ExpressionObjectVisitor.visitSend`

***

### visitTupleExpr()

> **visitTupleExpr**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`TupleExpression`](../Expressions/TupleExpression.md) |

#### Returns

`TReturn`

#### Inherited from

`ExpressionCoreVisitor.visitTupleExpr`

***

### visitYield()

> **visitYield**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Yield`](../Statements/Yield.md) |

#### Returns

`TReturn`

#### Inherited from

`ExpressionFunctionalVisitor.visitYield`
