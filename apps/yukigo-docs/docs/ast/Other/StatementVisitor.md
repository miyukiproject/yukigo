# Interface: StatementVisitor\<TReturn\>

## Extends

- `StatementControlFlowVisitor`\<`TReturn`\>.`StatementDeclarationsVisitor`\<`TReturn`\>.`StatementImperativeVisitor`\<`TReturn`\>.`StatementIoVisitor`\<`TReturn`\>.`StatementLogicVisitor`\<`TReturn`\>.`StatementOopVisitor`\<`TReturn`\>.`StatementValuesVisitor`\<`TReturn`\>

## Extended by

- [`StrictVisitor`](StrictVisitor.md)

## Type Parameters

| Type Parameter |
| ------ |
| `TReturn` |

## Methods

### visitAssignment()

> **visitAssignment**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Assignment`](../Statements/Assignment.md) |

#### Returns

`TReturn`

#### Inherited from

`StatementValuesVisitor.visitAssignment`

***

### visitAttribute()

> **visitAttribute**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Attribute`](../OOP/Attribute.md) |

#### Returns

`TReturn`

#### Inherited from

`StatementOopVisitor.visitAttribute`

***

### visitBreak()

> **visitBreak**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Break`](../Statements/Break.md) |

#### Returns

`TReturn`

#### Inherited from

`StatementControlFlowVisitor.visitBreak`

***

### visitCase()

> **visitCase**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Case`](../Expressions/Case.md) |

#### Returns

`TReturn`

#### Inherited from

`StatementControlFlowVisitor.visitCase`

***

### visitCatch()

> **visitCatch**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Catch`](../Statements/Catch.md) |

#### Returns

`TReturn`

#### Inherited from

`StatementControlFlowVisitor.visitCatch`

***

### visitClass()

> **visitClass**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Class`](../OOP/Class.md) |

#### Returns

`TReturn`

#### Inherited from

`StatementOopVisitor.visitClass`

***

### visitConstructor()

> **visitConstructor**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Constructor`](../Declarations/Constructor.md) |

#### Returns

`TReturn`

#### Inherited from

`StatementDeclarationsVisitor.visitConstructor`

***

### visitContinue()

> **visitContinue**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Continue`](../Statements/Continue.md) |

#### Returns

`TReturn`

#### Inherited from

`StatementControlFlowVisitor.visitContinue`

***

### visitEntryPoint()

> **visitEntryPoint**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`EntryPoint`](../Declarations/EntryPoint.md) |

#### Returns

`TReturn`

#### Inherited from

`StatementImperativeVisitor.visitEntryPoint`

***

### visitEnumeration()

> **visitEnumeration**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Enumeration`](../Declarations/Enumeration.md) |

#### Returns

`TReturn`

#### Inherited from

`StatementImperativeVisitor.visitEnumeration`

***

### visitEquation()

> **visitEquation**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Equation`](../Declarations/Equation.md) |

#### Returns

`TReturn`

#### Inherited from

`StatementDeclarationsVisitor.visitEquation`

***

### visitFact()

> **visitFact**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Fact`](../Logic/Fact.md) |

#### Returns

`TReturn`

#### Inherited from

`StatementLogicVisitor.visitFact`

***

### visitField()

> **visitField**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Field`](../Declarations/Field.md) |

#### Returns

`TReturn`

#### Inherited from

`StatementDeclarationsVisitor.visitField`

***

### visitFor()

> **visitFor**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`For`](../Statements/For.md) |

#### Returns

`TReturn`

#### Inherited from

`StatementControlFlowVisitor.visitFor`

***

### visitForLoop()

> **visitForLoop**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`ForLoop`](../Statements/ForLoop.md) |

#### Returns

`TReturn`

#### Inherited from

`StatementImperativeVisitor.visitForLoop`

***

### visitFunction()

> **visitFunction**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Function`](../Declarations/Function.md) |

#### Returns

`TReturn`

#### Inherited from

`StatementDeclarationsVisitor.visitFunction`

***

### visitIf()

> **visitIf**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`If`](../Expressions/If.md) |

#### Returns

`TReturn`

#### Inherited from

`StatementControlFlowVisitor.visitIf`

***

### visitInput()

> **visitInput**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Input`](../Statements/Input.md) |

#### Returns

`TReturn`

#### Inherited from

`StatementIoVisitor.visitInput`

***

### visitInterface()

> **visitInterface**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Interface`](../OOP/Interface.md) |

#### Returns

`TReturn`

#### Inherited from

`StatementOopVisitor.visitInterface`

***

### visitLogicConstraint()

> **visitLogicConstraint**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`LogicConstraint`](../Logic/LogicConstraint.md) |

#### Returns

`TReturn`

#### Inherited from

`StatementLogicVisitor.visitLogicConstraint`

***

### visitMethod()

> **visitMethod**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Method`](../OOP/Method.md) |

#### Returns

`TReturn`

#### Inherited from

`StatementOopVisitor.visitMethod`

***

### visitNativeBody()

> **visitNativeBody**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`NativeBody`](NativeBody.md) |

#### Returns

`TReturn`

#### Inherited from

`StatementDeclarationsVisitor.visitNativeBody`

***

### visitObject()

> **visitObject**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Object`](../OOP/Object.md) |

#### Returns

`TReturn`

#### Inherited from

`StatementOopVisitor.visitObject`

***

### visitPrimitiveMethod()

> **visitPrimitiveMethod**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`PrimitiveMethod`](../OOP/PrimitiveMethod.md) |

#### Returns

`TReturn`

#### Inherited from

`StatementOopVisitor.visitPrimitiveMethod`

***

### visitPrint()

> **visitPrint**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Print`](../Statements/Print.md) |

#### Returns

`TReturn`

#### Inherited from

`StatementIoVisitor.visitPrint`

***

### visitProcedure()

> **visitProcedure**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Procedure`](../Declarations/Procedure.md) |

#### Returns

`TReturn`

#### Inherited from

`StatementImperativeVisitor.visitProcedure`

***

### visitQuery()

> **visitQuery**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Query`](../Logic/Query.md) |

#### Returns

`TReturn`

#### Inherited from

`StatementLogicVisitor.visitQuery`

***

### visitRaise()

> **visitRaise**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Raise`](../Statements/Raise.md) |

#### Returns

`TReturn`

#### Inherited from

`StatementIoVisitor.visitRaise`

***

### visitRecord()

> **visitRecord**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Record`](../Declarations/Record.md) |

#### Returns

`TReturn`

#### Inherited from

`StatementDeclarationsVisitor.visitRecord`

***

### visitRepeat()

> **visitRepeat**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Repeat`](../Statements/Repeat.md) |

#### Returns

`TReturn`

#### Inherited from

`StatementImperativeVisitor.visitRepeat`

***

### visitReturn()

> **visitReturn**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Return`](../Statements/Return.md) |

#### Returns

`TReturn`

#### Inherited from

`StatementControlFlowVisitor.visitReturn`

***

### visitRule()

> **visitRule**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Rule`](../Logic/Rule.md) |

#### Returns

`TReturn`

#### Inherited from

`StatementLogicVisitor.visitRule`

***

### visitSelf()

> **visitSelf**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Self`](../OOP/Self.md) |

#### Returns

`TReturn`

#### Inherited from

`StatementOopVisitor.visitSelf`

***

### visitSequence()

> **visitSequence**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Sequence`](../Statements/Sequence.md) |

#### Returns

`TReturn`

#### Inherited from

`StatementValuesVisitor.visitSequence`

***

### visitStructure()

> **visitStructure**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Structure`](../Declarations/Structure.md) |

#### Returns

`TReturn`

#### Inherited from

`StatementImperativeVisitor.visitStructure`

***

### visitSuper()

> **visitSuper**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Super`](../OOP/Super.md) |

#### Returns

`TReturn`

#### Inherited from

`StatementOopVisitor.visitSuper`

***

### visitSwitch()

> **visitSwitch**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Switch`](../Expressions/Switch.md) |

#### Returns

`TReturn`

#### Inherited from

`StatementControlFlowVisitor.visitSwitch`

***

### visitTry()

> **visitTry**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Try`](../Statements/Try.md) |

#### Returns

`TReturn`

#### Inherited from

`StatementControlFlowVisitor.visitTry`

***

### visitUnguardedBody()

> **visitUnguardedBody**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`UnguardedBody`](../Declarations/UnguardedBody.md) |

#### Returns

`TReturn`

#### Inherited from

`StatementDeclarationsVisitor.visitUnguardedBody`

***

### visitVariable()

> **visitVariable**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Variable`](../Expressions/Variable.md) |

#### Returns

`TReturn`

#### Inherited from

`StatementValuesVisitor.visitVariable`

***

### visitWhile()

> **visitWhile**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`While`](../Statements/While.md) |

#### Returns

`TReturn`

#### Inherited from

`StatementImperativeVisitor.visitWhile`
