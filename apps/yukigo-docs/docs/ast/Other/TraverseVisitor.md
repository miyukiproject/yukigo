# Abstract Class: TraverseVisitor

## Extends

- [`TraverseBase`](TraverseBase.md)\<`this`\> & [`ExpressionVisitor`](ExpressionVisitor.md)\<`void`, `this`\> & [`PrimitiveVisitor`](PrimitiveVisitor.md)\<`void`, `this`\> & [`OperationVisitor`](OperationVisitor.md)\<`void`, `this`\> & [`PatternVisitor`](PatternVisitor.md)\<`void`, `this`\> & [`StatementVisitor`](StatementVisitor.md)\<`void`, `this`\> & [`TypeVisitor`](TypeVisitor.md)\<`void`, `this`\> & [`TestingVisitor`](TestingVisitor.md)\<`void`, `this`\> & [`TypeClassVisitor`](TypeClassVisitor.md)\<`void`, `this`\>

## Implements

- [`StrictVisitor`](StrictVisitor.md)\<`void`\>

## Constructors

### Constructor

> `abstract` **new TraverseVisitor**(...`args`): `TraverseVisitor`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| ...`args` | `unknown`[] |

#### Returns

`TraverseVisitor`

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).constructor`

## Methods

### fallback()

> `abstract` **fallback**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | `ASTNode` |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`fallback`](StrictVisitor.md#fallback)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).fallback`

***

### traverseBinary()

> **traverseBinary**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | \{ `left`: `ASTNode`; `right`: `ASTNode`; \} |
| `node.left` | `ASTNode` |
| `node.right` | `ASTNode` |

#### Returns

`void`

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).traverseBinary`

***

### traverseCollection()

> **traverseCollection**(`nodes`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `nodes` | `ASTNode`[] |

#### Returns

`void`

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).traverseCollection`

***

### traverseUnary()

> **traverseUnary**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | \{ `operand`: `ASTNode`; \} |
| `node.operand` | `ASTNode` |

#### Returns

`void`

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).traverseUnary`

***

### visit()

> **visit**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | `ASTNode` |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visit`](StrictVisitor.md#visit)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visit`

***

### visitApplication()

> **visitApplication**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Application`](../Expressions/Application.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitApplication`](StrictVisitor.md#visitapplication)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitApplication`

***

### visitApplicationPattern()

> **visitApplicationPattern**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`ApplicationPattern`](../Patterns/ApplicationPattern.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitApplicationPattern`](StrictVisitor.md#visitapplicationpattern)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitApplicationPattern`

***

### visitArithmeticBinaryOperation()

> **visitArithmeticBinaryOperation**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`ArithmeticBinaryOperation`](../Operators/ArithmeticBinaryOperation.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitArithmeticBinaryOperation`](StrictVisitor.md#visitarithmeticbinaryoperation)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitArithmeticBinaryOperation`

***

### visitArithmeticUnaryOperation()

> **visitArithmeticUnaryOperation**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`ArithmeticUnaryOperation`](../Operators/ArithmeticUnaryOperation.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitArithmeticUnaryOperation`](StrictVisitor.md#visitarithmeticunaryoperation)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitArithmeticUnaryOperation`

***

### visitAsPattern()

> **visitAsPattern**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`AsPattern`](../Patterns/AsPattern.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitAsPattern`](StrictVisitor.md#visitaspattern)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitAsPattern`

***

### visitAssert()

> **visitAssert**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Assert`](Assert.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitAssert`](StrictVisitor.md#visitassert)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitAssert`

***

### visitAssignment()

> **visitAssignment**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Assignment`](../Statements/Assignment.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitAssignment`](StrictVisitor.md#visitassignment)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitAssignment`

***

### visitAssignOperation()

> **visitAssignOperation**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`AssignOperation`](../Operators/AssignOperation.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitAssignOperation`](StrictVisitor.md#visitassignoperation)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitAssignOperation`

***

### visitAttribute()

> **visitAttribute**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Attribute`](../OOP/Attribute.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitAttribute`](StrictVisitor.md#visitattribute)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitAttribute`

***

### visitBitwiseBinaryOperation()

> **visitBitwiseBinaryOperation**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`BitwiseBinaryOperation`](../Operators/BitwiseBinaryOperation.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitBitwiseBinaryOperation`](StrictVisitor.md#visitbitwisebinaryoperation)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitBitwiseBinaryOperation`

***

### visitBitwiseUnaryOperation()

> **visitBitwiseUnaryOperation**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`BitwiseUnaryOperation`](../Operators/BitwiseUnaryOperation.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitBitwiseUnaryOperation`](StrictVisitor.md#visitbitwiseunaryoperation)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitBitwiseUnaryOperation`

***

### visitBooleanPrimitive()

> **visitBooleanPrimitive**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`BooleanPrimitive`](../Literals/BooleanPrimitive.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitBooleanPrimitive`](StrictVisitor.md#visitbooleanprimitive)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitBooleanPrimitive`

***

### visitBreak()

> **visitBreak**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Break`](../Statements/Break.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitBreak`](StrictVisitor.md#visitbreak)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitBreak`

***

### visitCall()

> **visitCall**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Call`](../Logic/Call.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitCall`](StrictVisitor.md#visitcall)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitCall`

***

### visitCase()

> **visitCase**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Case`](../Expressions/Case.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitCase`](StrictVisitor.md#visitcase)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitCase`

***

### visitCatch()

> **visitCatch**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Catch`](../Statements/Catch.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitCatch`](StrictVisitor.md#visitcatch)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitCatch`

***

### visitCharPrimitive()

> **visitCharPrimitive**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`CharPrimitive`](../Literals/CharPrimitive.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitCharPrimitive`](StrictVisitor.md#visitcharprimitive)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitCharPrimitive`

***

### visitClass()

> **visitClass**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Class`](../OOP/Class.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitClass`](StrictVisitor.md#visitclass)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitClass`

***

### visitComparisonOperation()

> **visitComparisonOperation**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`ComparisonOperation`](../Operators/ComparisonOperation.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitComparisonOperation`](StrictVisitor.md#visitcomparisonoperation)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitComparisonOperation`

***

### visitCompositionExpression()

> **visitCompositionExpression**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`CompositionExpression`](../Expressions/CompositionExpression.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitCompositionExpression`](StrictVisitor.md#visitcompositionexpression)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitCompositionExpression`

***

### visitConsExpr()

> **visitConsExpr**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`ConsExpression`](../Expressions/ConsExpression.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitConsExpr`](StrictVisitor.md#visitconsexpr)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitConsExpr`

***

### visitConsPattern()

> **visitConsPattern**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`ConsPattern`](../Patterns/ConsPattern.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitConsPattern`](StrictVisitor.md#visitconspattern)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitConsPattern`

***

### visitConstrainedType()

> **visitConstrainedType**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`ConstrainedType`](../Types/ConstrainedType.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitConstrainedType`](StrictVisitor.md#visitconstrainedtype)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitConstrainedType`

***

### visitConstraint()

> **visitConstraint**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Constraint`](../Types/Constraint.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitConstraint`](StrictVisitor.md#visitconstraint)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitConstraint`

***

### visitConstructor()

> **visitConstructor**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Constructor`](../Declarations/Constructor.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitConstructor`](StrictVisitor.md#visitconstructor)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitConstructor`

***

### visitConstructorPattern()

> **visitConstructorPattern**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`ConstructorPattern`](../Patterns/ConstructorPattern.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitConstructorPattern`](StrictVisitor.md#visitconstructorpattern)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitConstructorPattern`

***

### visitContinue()

> **visitContinue**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Continue`](../Statements/Continue.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitContinue`](StrictVisitor.md#visitcontinue)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitContinue`

***

### visitDataExpr()

> **visitDataExpr**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`DataExpression`](../Expressions/DataExpression.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitDataExpr`](StrictVisitor.md#visitdataexpr)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitDataExpr`

***

### visitEntryPoint()

> **visitEntryPoint**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`EntryPoint`](../Declarations/EntryPoint.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitEntryPoint`](StrictVisitor.md#visitentrypoint)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitEntryPoint`

***

### visitEnumeration()

> **visitEnumeration**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Enumeration`](../Declarations/Enumeration.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitEnumeration`](StrictVisitor.md#visitenumeration)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitEnumeration`

***

### visitEquality()

> **visitEquality**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Equality`](Equality.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitEquality`](StrictVisitor.md#visitequality)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitEquality`

***

### visitEquation()

> **visitEquation**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Equation`](../Declarations/Equation.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitEquation`](StrictVisitor.md#visitequation)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitEquation`

***

### visitExist()

> **visitExist**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Exist`](../Logic/Exist.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitExist`](StrictVisitor.md#visitexist)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitExist`

***

### visitFact()

> **visitFact**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Fact`](../Logic/Fact.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitFact`](StrictVisitor.md#visitfact)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitFact`

***

### visitFailure()

> **visitFailure**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Failure`](Failure.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitFailure`](StrictVisitor.md#visitfailure)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitFailure`

***

### visitField()

> **visitField**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Field`](../Declarations/Field.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitField`](StrictVisitor.md#visitfield)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitField`

***

### visitFieldExpr()

> **visitFieldExpr**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`FieldExpression`](../Expressions/FieldExpression.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitFieldExpr`](StrictVisitor.md#visitfieldexpr)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitFieldExpr`

***

### visitFindall()

> **visitFindall**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Findall`](../Logic/Findall.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitFindall`](StrictVisitor.md#visitfindall)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitFindall`

***

### visitFor()

> **visitFor**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`For`](../Statements/For.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitFor`](StrictVisitor.md#visitfor)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitFor`

***

### visitForall()

> **visitForall**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Forall`](../Logic/Forall.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitForall`](StrictVisitor.md#visitforall)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitForall`

***

### visitForLoop()

> **visitForLoop**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`ForLoop`](../Statements/ForLoop.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitForLoop`](StrictVisitor.md#visitforloop)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitForLoop`

***

### visitFunction()

> **visitFunction**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Function`](../Declarations/Function.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitFunction`](StrictVisitor.md#visitfunction)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitFunction`

***

### visitFunctorPattern()

> **visitFunctorPattern**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`FunctorPattern`](../Patterns/FunctorPattern.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitFunctorPattern`](StrictVisitor.md#visitfunctorpattern)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitFunctorPattern`

***

### visitGenerator()

> **visitGenerator**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Generator`](../Declarations/Generator.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitGenerator`](StrictVisitor.md#visitgenerator)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitGenerator`

***

### visitGoal()

> **visitGoal**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Goal`](../Logic/Goal.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitGoal`](StrictVisitor.md#visitgoal)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitGoal`

***

### visitGuard()

> **visitGuard**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Guard`](Guard.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitGuard`](StrictVisitor.md#visitguard)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitGuard`

***

### visitGuardedExpression()

> **visitGuardedExpression**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`GuardedExpression`](GuardedExpression.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitGuardedExpression`](StrictVisitor.md#visitguardedexpression)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitGuardedExpression`

***

### visitIf()

> **visitIf**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`If`](../Expressions/If.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitIf`](StrictVisitor.md#visitif)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitIf`

***

### visitImplement()

> **visitImplement**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Implement`](../OOP/Implement.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitImplement`](StrictVisitor.md#visitimplement)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitImplement`

***

### visitInput()

> **visitInput**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Input`](../Statements/Input.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitInput`](StrictVisitor.md#visitinput)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitInput`

***

### visitInstance()

> **visitInstance**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Instance`](../Declarations/Instance.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitInstance`](StrictVisitor.md#visitinstance)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitInstance`

***

### visitInterface()

> **visitInterface**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Interface`](../OOP/Interface.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitInterface`](StrictVisitor.md#visitinterface)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitInterface`

***

### visitLambda()

> **visitLambda**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Lambda`](../Expressions/Lambda.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitLambda`](StrictVisitor.md#visitlambda)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitLambda`

***

### visitLetInExpr()

> **visitLetInExpr**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`LetInExpression`](../Expressions/LetInExpression.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitLetInExpr`](StrictVisitor.md#visitletinexpr)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitLetInExpr`

***

### visitListBinaryOperation()

> **visitListBinaryOperation**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`ListBinaryOperation`](../Operators/ListBinaryOperation.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitListBinaryOperation`](StrictVisitor.md#visitlistbinaryoperation)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitListBinaryOperation`

***

### visitListComprehension()

> **visitListComprehension**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`ListComprehension`](../Expressions/ListComprehension.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitListComprehension`](StrictVisitor.md#visitlistcomprehension)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitListComprehension`

***

### visitListPattern()

> **visitListPattern**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`ListPattern`](../Patterns/ListPattern.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitListPattern`](StrictVisitor.md#visitlistpattern)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitListPattern`

***

### visitListPrimitive()

> **visitListPrimitive**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`ListPrimitive`](../Literals/ListPrimitive.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitListPrimitive`](StrictVisitor.md#visitlistprimitive)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitListPrimitive`

***

### visitListType()

> **visitListType**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`ListType`](../Types/ListType.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitListType`](StrictVisitor.md#visitlisttype)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitListType`

***

### visitListUnaryOperation()

> **visitListUnaryOperation**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`ListUnaryOperation`](../Operators/ListUnaryOperation.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitListUnaryOperation`](StrictVisitor.md#visitlistunaryoperation)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitListUnaryOperation`

***

### visitLiteralPattern()

> **visitLiteralPattern**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`LiteralPattern`](../Patterns/LiteralPattern.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitLiteralPattern`](StrictVisitor.md#visitliteralpattern)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitLiteralPattern`

***

### visitLogicalBinaryOperation()

> **visitLogicalBinaryOperation**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`LogicalBinaryOperation`](../Operators/LogicalBinaryOperation.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitLogicalBinaryOperation`](StrictVisitor.md#visitlogicalbinaryoperation)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitLogicalBinaryOperation`

***

### visitLogicalUnaryOperation()

> **visitLogicalUnaryOperation**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`LogicalUnaryOperation`](../Operators/LogicalUnaryOperation.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitLogicalUnaryOperation`](StrictVisitor.md#visitlogicalunaryoperation)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitLogicalUnaryOperation`

***

### visitLogicConstraint()

> **visitLogicConstraint**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`LogicConstraint`](../Logic/LogicConstraint.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitLogicConstraint`](StrictVisitor.md#visitlogicconstraint)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitLogicConstraint`

***

### visitMethod()

> **visitMethod**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Method`](../OOP/Method.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitMethod`](StrictVisitor.md#visitmethod)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitMethod`

***

### visitNamedArgument()

> **visitNamedArgument**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`NamedArgument`](NamedArgument.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitNamedArgument`](StrictVisitor.md#visitnamedargument)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitNamedArgument`

***

### visitNativeBody()

> **visitNativeBody**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`NativeBody`](NativeBody.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitNativeBody`](StrictVisitor.md#visitnativebody)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitNativeBody`

***

### visitNew()

> **visitNew**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`New`](../OOP/New.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitNew`](StrictVisitor.md#visitnew)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitNew`

***

### visitNilPrimitive()

> **visitNilPrimitive**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`NilPrimitive`](../Literals/NilPrimitive.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitNilPrimitive`](StrictVisitor.md#visitnilprimitive)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitNilPrimitive`

***

### visitNot()

> **visitNot**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Not`](../Logic/Not.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitNot`](StrictVisitor.md#visitnot)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitNot`

***

### visitNumberPrimitive()

> **visitNumberPrimitive**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`NumberPrimitive`](../Literals/NumberPrimitive.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitNumberPrimitive`](StrictVisitor.md#visitnumberprimitive)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitNumberPrimitive`

***

### visitObject()

> **visitObject**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Object`](../OOP/Object.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitObject`](StrictVisitor.md#visitobject)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitObject`

***

### visitOtherwise()

> **visitOtherwise**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Otherwise`](../Declarations/Otherwise.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitOtherwise`](StrictVisitor.md#visitotherwise)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitOtherwise`

***

### visitParameterizedType()

> **visitParameterizedType**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`ParameterizedType`](../Types/ParameterizedType.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitParameterizedType`](StrictVisitor.md#visitparameterizedtype)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitParameterizedType`

***

### visitPrimitiveMethod()

> **visitPrimitiveMethod**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`PrimitiveMethod`](../OOP/PrimitiveMethod.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitPrimitiveMethod`](StrictVisitor.md#visitprimitivemethod)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitPrimitiveMethod`

***

### visitPrint()

> **visitPrint**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Print`](../Statements/Print.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitPrint`](StrictVisitor.md#visitprint)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitPrint`

***

### visitProcedure()

> **visitProcedure**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Procedure`](../Declarations/Procedure.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitProcedure`](StrictVisitor.md#visitprocedure)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitProcedure`

***

### visitQuery()

> **visitQuery**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Query`](../Logic/Query.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitQuery`](StrictVisitor.md#visitquery)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitQuery`

***

### visitRaise()

> **visitRaise**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Raise`](../Statements/Raise.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitRaise`](StrictVisitor.md#visitraise)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitRaise`

***

### visitRangeExpression()

> **visitRangeExpression**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`RangeExpression`](../Expressions/RangeExpression.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitRangeExpression`](StrictVisitor.md#visitrangeexpression)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitRangeExpression`

***

### visitRecord()

> **visitRecord**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Record`](../Declarations/Record.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitRecord`](StrictVisitor.md#visitrecord)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitRecord`

***

### visitRepeat()

> **visitRepeat**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Repeat`](../Statements/Repeat.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitRepeat`](StrictVisitor.md#visitrepeat)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitRepeat`

***

### visitReturn()

> **visitReturn**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Return`](../Statements/Return.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitReturn`](StrictVisitor.md#visitreturn)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitReturn`

***

### visitRule()

> **visitRule**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Rule`](../Logic/Rule.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitRule`](StrictVisitor.md#visitrule)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitRule`

***

### visitSelf()

> **visitSelf**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Self`](../OOP/Self.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitSelf`](StrictVisitor.md#visitself)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitSelf`

***

### visitSend()

> **visitSend**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Send`](../OOP/Send.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitSend`](StrictVisitor.md#visitsend)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitSend`

***

### visitSequence()

> **visitSequence**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Sequence`](../Statements/Sequence.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitSequence`](StrictVisitor.md#visitsequence)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitSequence`

***

### visitSimpleType()

> **visitSimpleType**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`SimpleType`](../Types/SimpleType.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitSimpleType`](StrictVisitor.md#visitsimpletype)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitSimpleType`

***

### visitStringOperation()

> **visitStringOperation**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`StringOperation`](../Operators/StringOperation.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitStringOperation`](StrictVisitor.md#visitstringoperation)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitStringOperation`

***

### visitStringPrimitive()

> **visitStringPrimitive**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`StringPrimitive`](../Literals/StringPrimitive.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitStringPrimitive`](StrictVisitor.md#visitstringprimitive)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitStringPrimitive`

***

### visitStructure()

> **visitStructure**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Structure`](../Declarations/Structure.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitStructure`](StrictVisitor.md#visitstructure)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitStructure`

***

### visitSuper()

> **visitSuper**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Super`](../OOP/Super.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitSuper`](StrictVisitor.md#visitsuper)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitSuper`

***

### visitSwitch()

> **visitSwitch**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Switch`](../Expressions/Switch.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitSwitch`](StrictVisitor.md#visitswitch)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitSwitch`

***

### visitSymbolPrimitive()

> **visitSymbolPrimitive**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`SymbolPrimitive`](../Literals/SymbolPrimitive.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitSymbolPrimitive`](StrictVisitor.md#visitsymbolprimitive)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitSymbolPrimitive`

***

### visitTest()

> **visitTest**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Test`](Test.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitTest`](StrictVisitor.md#visittest)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitTest`

***

### visitTestGroup()

> **visitTestGroup**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`TestGroup`](TestGroup.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitTestGroup`](StrictVisitor.md#visittestgroup)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitTestGroup`

***

### visitTruth()

> **visitTruth**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Truth`](Truth.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitTruth`](StrictVisitor.md#visittruth)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitTruth`

***

### visitTry()

> **visitTry**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Try`](../Statements/Try.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitTry`](StrictVisitor.md#visittry)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitTry`

***

### visitTupleExpr()

> **visitTupleExpr**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`TupleExpression`](../Expressions/TupleExpression.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitTupleExpr`](StrictVisitor.md#visittupleexpr)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitTupleExpr`

***

### visitTuplePattern()

> **visitTuplePattern**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`TuplePattern`](../Patterns/TuplePattern.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitTuplePattern`](StrictVisitor.md#visittuplepattern)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitTuplePattern`

***

### visitTupleType()

> **visitTupleType**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`TupleType`](../Types/TupleType.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitTupleType`](StrictVisitor.md#visittupletype)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitTupleType`

***

### visitTypeAlias()

> **visitTypeAlias**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`TypeAlias`](../Types/TypeAlias.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitTypeAlias`](StrictVisitor.md#visittypealias)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitTypeAlias`

***

### visitTypeApplication()

> **visitTypeApplication**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`TypeApplication`](../Types/TypeApplication.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitTypeApplication`](StrictVisitor.md#visittypeapplication)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitTypeApplication`

***

### visitTypeCast()

> **visitTypeCast**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`TypeCast`](../Types/TypeCast.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitTypeCast`](StrictVisitor.md#visittypecast)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitTypeCast`

***

### visitTypeClass()

> **visitTypeClass**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`TypeClass`](../Declarations/TypeClass.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitTypeClass`](StrictVisitor.md#visittypeclass)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitTypeClass`

***

### visitTypePattern()

> **visitTypePattern**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`TypePattern`](../Patterns/TypePattern.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitTypePattern`](StrictVisitor.md#visittypepattern)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitTypePattern`

***

### visitTypeSignature()

> **visitTypeSignature**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`TypeSignature`](../Types/TypeSignature.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitTypeSignature`](StrictVisitor.md#visittypesignature)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitTypeSignature`

***

### visitTypeVar()

> **visitTypeVar**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`TypeVar`](../Types/TypeVar.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitTypeVar`](StrictVisitor.md#visittypevar)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitTypeVar`

***

### visitUnguardedBody()

> **visitUnguardedBody**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`UnguardedBody`](../Declarations/UnguardedBody.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitUnguardedBody`](StrictVisitor.md#visitunguardedbody)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitUnguardedBody`

***

### visitUnifyOperation()

> **visitUnifyOperation**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`UnifyOperation`](../Logic/UnifyOperation.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitUnifyOperation`](StrictVisitor.md#visitunifyoperation)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitUnifyOperation`

***

### visitUnionPattern()

> **visitUnionPattern**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`UnionPattern`](../Patterns/UnionPattern.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitUnionPattern`](StrictVisitor.md#visitunionpattern)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitUnionPattern`

***

### visitVariable()

> **visitVariable**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Variable`](../Expressions/Variable.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitVariable`](StrictVisitor.md#visitvariable)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitVariable`

***

### visitVariablePattern()

> **visitVariablePattern**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`VariablePattern`](../Patterns/VariablePattern.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitVariablePattern`](StrictVisitor.md#visitvariablepattern)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitVariablePattern`

***

### visitWhile()

> **visitWhile**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`While`](../Statements/While.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitWhile`](StrictVisitor.md#visitwhile)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitWhile`

***

### visitWildcardPattern()

> **visitWildcardPattern**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`WildcardPattern`](../Patterns/WildcardPattern.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitWildcardPattern`](StrictVisitor.md#visitwildcardpattern)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitWildcardPattern`

***

### visitYield()

> **visitYield**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Yield`](../Statements/Yield.md) |

#### Returns

`void`

#### Implementation of

[`StrictVisitor`](StrictVisitor.md).[`visitYield`](StrictVisitor.md#visityield)

#### Inherited from

`TypeClassTraverser( TestingTraverser( TypeTraverser( StatementTraverser( PatternTraverser( OperationTraverser( PrimitiveTraverser(ExpressionTraverser(TraverseBase)), ), ), ), ), ), ).visitYield`
