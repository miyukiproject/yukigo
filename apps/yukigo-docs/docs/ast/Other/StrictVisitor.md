# Interface: StrictVisitor\<TReturn\>

## Extends

- [`BaseVisitor`](BaseVisitor.md)\<`TReturn`\>.[`ExpressionVisitor`](ExpressionVisitor.md)\<`TReturn`\>.[`OperationVisitor`](OperationVisitor.md)\<`TReturn`\>.[`PatternVisitor`](PatternVisitor.md)\<`TReturn`\>.[`PrimitiveVisitor`](PrimitiveVisitor.md)\<`TReturn`\>.[`StatementVisitor`](StatementVisitor.md)\<`TReturn`\>.[`TypeVisitor`](TypeVisitor.md)\<`TReturn`\>.[`TestingVisitor`](TestingVisitor.md)\<`TReturn`\>.[`TypeClassVisitor`](TypeClassVisitor.md)\<`TReturn`\>

## Type Parameters

| Type Parameter |
| ------ |
| `TReturn` |

## Methods

### fallback()

> **fallback**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | `ASTNode` |

#### Returns

`TReturn`

#### Inherited from

[`BaseVisitor`](BaseVisitor.md).[`fallback`](BaseVisitor.md#fallback)

***

### visit()

> **visit**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | `ASTNode` |

#### Returns

`TReturn`

#### Inherited from

[`BaseVisitor`](BaseVisitor.md).[`visit`](BaseVisitor.md#visit)

***

### visitApplication()

> **visitApplication**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Application`](../Expressions/Application.md) |

#### Returns

`TReturn`

#### Inherited from

[`ExpressionVisitor`](ExpressionVisitor.md).[`visitApplication`](ExpressionVisitor.md#visitapplication)

***

### visitApplicationPattern()

> **visitApplicationPattern**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`ApplicationPattern`](../Patterns/ApplicationPattern.md) |

#### Returns

`TReturn`

#### Inherited from

[`PatternVisitor`](PatternVisitor.md).[`visitApplicationPattern`](PatternVisitor.md#visitapplicationpattern)

***

### visitArithmeticBinaryOperation()

> **visitArithmeticBinaryOperation**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`ArithmeticBinaryOperation`](../Operators/ArithmeticBinaryOperation.md) |

#### Returns

`TReturn`

#### Inherited from

[`OperationVisitor`](OperationVisitor.md).[`visitArithmeticBinaryOperation`](OperationVisitor.md#visitarithmeticbinaryoperation)

***

### visitArithmeticUnaryOperation()

> **visitArithmeticUnaryOperation**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`ArithmeticUnaryOperation`](../Operators/ArithmeticUnaryOperation.md) |

#### Returns

`TReturn`

#### Inherited from

[`OperationVisitor`](OperationVisitor.md).[`visitArithmeticUnaryOperation`](OperationVisitor.md#visitarithmeticunaryoperation)

***

### visitAsPattern()

> **visitAsPattern**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`AsPattern`](../Patterns/AsPattern.md) |

#### Returns

`TReturn`

#### Inherited from

[`PatternVisitor`](PatternVisitor.md).[`visitAsPattern`](PatternVisitor.md#visitaspattern)

***

### visitAssert()

> **visitAssert**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Assert`](Assert.md) |

#### Returns

`TReturn`

#### Inherited from

[`TestingVisitor`](TestingVisitor.md).[`visitAssert`](TestingVisitor.md#visitassert)

***

### visitAssignment()

> **visitAssignment**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Assignment`](../Statements/Assignment.md) |

#### Returns

`TReturn`

#### Inherited from

[`StatementVisitor`](StatementVisitor.md).[`visitAssignment`](StatementVisitor.md#visitassignment)

***

### visitAssignOperation()

> **visitAssignOperation**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`AssignOperation`](../Operators/AssignOperation.md) |

#### Returns

`TReturn`

#### Inherited from

[`OperationVisitor`](OperationVisitor.md).[`visitAssignOperation`](OperationVisitor.md#visitassignoperation)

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

[`StatementVisitor`](StatementVisitor.md).[`visitAttribute`](StatementVisitor.md#visitattribute)

***

### visitBitwiseBinaryOperation()

> **visitBitwiseBinaryOperation**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`BitwiseBinaryOperation`](../Operators/BitwiseBinaryOperation.md) |

#### Returns

`TReturn`

#### Inherited from

[`OperationVisitor`](OperationVisitor.md).[`visitBitwiseBinaryOperation`](OperationVisitor.md#visitbitwisebinaryoperation)

***

### visitBitwiseUnaryOperation()

> **visitBitwiseUnaryOperation**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`BitwiseUnaryOperation`](../Operators/BitwiseUnaryOperation.md) |

#### Returns

`TReturn`

#### Inherited from

[`OperationVisitor`](OperationVisitor.md).[`visitBitwiseUnaryOperation`](OperationVisitor.md#visitbitwiseunaryoperation)

***

### visitBooleanPrimitive()

> **visitBooleanPrimitive**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`BooleanPrimitive`](../Literals/BooleanPrimitive.md) |

#### Returns

`TReturn`

#### Inherited from

[`PrimitiveVisitor`](PrimitiveVisitor.md).[`visitBooleanPrimitive`](PrimitiveVisitor.md#visitbooleanprimitive)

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

[`StatementVisitor`](StatementVisitor.md).[`visitBreak`](StatementVisitor.md#visitbreak)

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

[`ExpressionVisitor`](ExpressionVisitor.md).[`visitCall`](ExpressionVisitor.md#visitcall)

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

[`StatementVisitor`](StatementVisitor.md).[`visitCase`](StatementVisitor.md#visitcase)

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

[`StatementVisitor`](StatementVisitor.md).[`visitCatch`](StatementVisitor.md#visitcatch)

***

### visitCharPrimitive()

> **visitCharPrimitive**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`CharPrimitive`](../Literals/CharPrimitive.md) |

#### Returns

`TReturn`

#### Inherited from

[`PrimitiveVisitor`](PrimitiveVisitor.md).[`visitCharPrimitive`](PrimitiveVisitor.md#visitcharprimitive)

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

[`StatementVisitor`](StatementVisitor.md).[`visitClass`](StatementVisitor.md#visitclass)

***

### visitComparisonOperation()

> **visitComparisonOperation**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`ComparisonOperation`](../Operators/ComparisonOperation.md) |

#### Returns

`TReturn`

#### Inherited from

[`OperationVisitor`](OperationVisitor.md).[`visitComparisonOperation`](OperationVisitor.md#visitcomparisonoperation)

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

[`ExpressionVisitor`](ExpressionVisitor.md).[`visitCompositionExpression`](ExpressionVisitor.md#visitcompositionexpression)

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

[`ExpressionVisitor`](ExpressionVisitor.md).[`visitConsExpr`](ExpressionVisitor.md#visitconsexpr)

***

### visitConsPattern()

> **visitConsPattern**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`ConsPattern`](../Patterns/ConsPattern.md) |

#### Returns

`TReturn`

#### Inherited from

[`PatternVisitor`](PatternVisitor.md).[`visitConsPattern`](PatternVisitor.md#visitconspattern)

***

### visitConstrainedType()

> **visitConstrainedType**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`ConstrainedType`](../Types/ConstrainedType.md) |

#### Returns

`TReturn`

#### Inherited from

[`TypeVisitor`](TypeVisitor.md).[`visitConstrainedType`](TypeVisitor.md#visitconstrainedtype)

***

### visitConstraint()

> **visitConstraint**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Constraint`](../Types/Constraint.md) |

#### Returns

`TReturn`

#### Inherited from

[`TypeVisitor`](TypeVisitor.md).[`visitConstraint`](TypeVisitor.md#visitconstraint)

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

[`StatementVisitor`](StatementVisitor.md).[`visitConstructor`](StatementVisitor.md#visitconstructor)

***

### visitConstructorPattern()

> **visitConstructorPattern**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`ConstructorPattern`](../Patterns/ConstructorPattern.md) |

#### Returns

`TReturn`

#### Inherited from

[`PatternVisitor`](PatternVisitor.md).[`visitConstructorPattern`](PatternVisitor.md#visitconstructorpattern)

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

[`StatementVisitor`](StatementVisitor.md).[`visitContinue`](StatementVisitor.md#visitcontinue)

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

[`ExpressionVisitor`](ExpressionVisitor.md).[`visitDataExpr`](ExpressionVisitor.md#visitdataexpr)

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

[`StatementVisitor`](StatementVisitor.md).[`visitEntryPoint`](StatementVisitor.md#visitentrypoint)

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

[`StatementVisitor`](StatementVisitor.md).[`visitEnumeration`](StatementVisitor.md#visitenumeration)

***

### visitEquality()

> **visitEquality**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Equality`](Equality.md) |

#### Returns

`TReturn`

#### Inherited from

[`TestingVisitor`](TestingVisitor.md).[`visitEquality`](TestingVisitor.md#visitequality)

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

[`StatementVisitor`](StatementVisitor.md).[`visitEquation`](StatementVisitor.md#visitequation)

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

[`ExpressionVisitor`](ExpressionVisitor.md).[`visitExist`](ExpressionVisitor.md#visitexist)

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

[`StatementVisitor`](StatementVisitor.md).[`visitFact`](StatementVisitor.md#visitfact)

***

### visitFailure()

> **visitFailure**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Failure`](Failure.md) |

#### Returns

`TReturn`

#### Inherited from

[`TestingVisitor`](TestingVisitor.md).[`visitFailure`](TestingVisitor.md#visitfailure)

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

[`StatementVisitor`](StatementVisitor.md).[`visitField`](StatementVisitor.md#visitfield)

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

[`ExpressionVisitor`](ExpressionVisitor.md).[`visitFieldExpr`](ExpressionVisitor.md#visitfieldexpr)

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

[`ExpressionVisitor`](ExpressionVisitor.md).[`visitFindall`](ExpressionVisitor.md#visitfindall)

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

[`StatementVisitor`](StatementVisitor.md).[`visitFor`](StatementVisitor.md#visitfor)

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

[`ExpressionVisitor`](ExpressionVisitor.md).[`visitForall`](ExpressionVisitor.md#visitforall)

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

[`StatementVisitor`](StatementVisitor.md).[`visitForLoop`](StatementVisitor.md#visitforloop)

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

[`StatementVisitor`](StatementVisitor.md).[`visitFunction`](StatementVisitor.md#visitfunction)

***

### visitFunctorPattern()

> **visitFunctorPattern**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`FunctorPattern`](../Patterns/FunctorPattern.md) |

#### Returns

`TReturn`

#### Inherited from

[`PatternVisitor`](PatternVisitor.md).[`visitFunctorPattern`](PatternVisitor.md#visitfunctorpattern)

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

[`ExpressionVisitor`](ExpressionVisitor.md).[`visitGenerator`](ExpressionVisitor.md#visitgenerator)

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

[`ExpressionVisitor`](ExpressionVisitor.md).[`visitGoal`](ExpressionVisitor.md#visitgoal)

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

[`ExpressionVisitor`](ExpressionVisitor.md).[`visitGuard`](ExpressionVisitor.md#visitguard)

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

[`ExpressionVisitor`](ExpressionVisitor.md).[`visitGuardedExpression`](ExpressionVisitor.md#visitguardedexpression)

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

[`StatementVisitor`](StatementVisitor.md).[`visitIf`](StatementVisitor.md#visitif)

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

[`ExpressionVisitor`](ExpressionVisitor.md).[`visitImplement`](ExpressionVisitor.md#visitimplement)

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

[`StatementVisitor`](StatementVisitor.md).[`visitInput`](StatementVisitor.md#visitinput)

***

### visitInstance()

> **visitInstance**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Instance`](../Declarations/Instance.md) |

#### Returns

`TReturn`

#### Inherited from

[`TypeClassVisitor`](TypeClassVisitor.md).[`visitInstance`](TypeClassVisitor.md#visitinstance)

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

[`StatementVisitor`](StatementVisitor.md).[`visitInterface`](StatementVisitor.md#visitinterface)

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

[`ExpressionVisitor`](ExpressionVisitor.md).[`visitLambda`](ExpressionVisitor.md#visitlambda)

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

[`ExpressionVisitor`](ExpressionVisitor.md).[`visitLetInExpr`](ExpressionVisitor.md#visitletinexpr)

***

### visitListBinaryOperation()

> **visitListBinaryOperation**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`ListBinaryOperation`](../Operators/ListBinaryOperation.md) |

#### Returns

`TReturn`

#### Inherited from

[`OperationVisitor`](OperationVisitor.md).[`visitListBinaryOperation`](OperationVisitor.md#visitlistbinaryoperation)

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

[`ExpressionVisitor`](ExpressionVisitor.md).[`visitListComprehension`](ExpressionVisitor.md#visitlistcomprehension)

***

### visitListPattern()

> **visitListPattern**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`ListPattern`](../Patterns/ListPattern.md) |

#### Returns

`TReturn`

#### Inherited from

[`PatternVisitor`](PatternVisitor.md).[`visitListPattern`](PatternVisitor.md#visitlistpattern)

***

### visitListPrimitive()

> **visitListPrimitive**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`ListPrimitive`](../Literals/ListPrimitive.md) |

#### Returns

`TReturn`

#### Inherited from

[`PrimitiveVisitor`](PrimitiveVisitor.md).[`visitListPrimitive`](PrimitiveVisitor.md#visitlistprimitive)

***

### visitListType()

> **visitListType**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`ListType`](../Types/ListType.md) |

#### Returns

`TReturn`

#### Inherited from

[`TypeVisitor`](TypeVisitor.md).[`visitListType`](TypeVisitor.md#visitlisttype)

***

### visitListUnaryOperation()

> **visitListUnaryOperation**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`ListUnaryOperation`](../Operators/ListUnaryOperation.md) |

#### Returns

`TReturn`

#### Inherited from

[`OperationVisitor`](OperationVisitor.md).[`visitListUnaryOperation`](OperationVisitor.md#visitlistunaryoperation)

***

### visitLiteralPattern()

> **visitLiteralPattern**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`LiteralPattern`](../Patterns/LiteralPattern.md) |

#### Returns

`TReturn`

#### Inherited from

[`PatternVisitor`](PatternVisitor.md).[`visitLiteralPattern`](PatternVisitor.md#visitliteralpattern)

***

### visitLogicalBinaryOperation()

> **visitLogicalBinaryOperation**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`LogicalBinaryOperation`](../Operators/LogicalBinaryOperation.md) |

#### Returns

`TReturn`

#### Inherited from

[`OperationVisitor`](OperationVisitor.md).[`visitLogicalBinaryOperation`](OperationVisitor.md#visitlogicalbinaryoperation)

***

### visitLogicalUnaryOperation()

> **visitLogicalUnaryOperation**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`LogicalUnaryOperation`](../Operators/LogicalUnaryOperation.md) |

#### Returns

`TReturn`

#### Inherited from

[`OperationVisitor`](OperationVisitor.md).[`visitLogicalUnaryOperation`](OperationVisitor.md#visitlogicalunaryoperation)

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

[`StatementVisitor`](StatementVisitor.md).[`visitLogicConstraint`](StatementVisitor.md#visitlogicconstraint)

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

[`StatementVisitor`](StatementVisitor.md).[`visitMethod`](StatementVisitor.md#visitmethod)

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

[`ExpressionVisitor`](ExpressionVisitor.md).[`visitNamedArgument`](ExpressionVisitor.md#visitnamedargument)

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

[`StatementVisitor`](StatementVisitor.md).[`visitNativeBody`](StatementVisitor.md#visitnativebody)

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

[`ExpressionVisitor`](ExpressionVisitor.md).[`visitNew`](ExpressionVisitor.md#visitnew)

***

### visitNilPrimitive()

> **visitNilPrimitive**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`NilPrimitive`](../Literals/NilPrimitive.md) |

#### Returns

`TReturn`

#### Inherited from

[`PrimitiveVisitor`](PrimitiveVisitor.md).[`visitNilPrimitive`](PrimitiveVisitor.md#visitnilprimitive)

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

[`ExpressionVisitor`](ExpressionVisitor.md).[`visitNot`](ExpressionVisitor.md#visitnot)

***

### visitNumberPrimitive()

> **visitNumberPrimitive**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`NumberPrimitive`](../Literals/NumberPrimitive.md) |

#### Returns

`TReturn`

#### Inherited from

[`PrimitiveVisitor`](PrimitiveVisitor.md).[`visitNumberPrimitive`](PrimitiveVisitor.md#visitnumberprimitive)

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

[`StatementVisitor`](StatementVisitor.md).[`visitObject`](StatementVisitor.md#visitobject)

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

[`ExpressionVisitor`](ExpressionVisitor.md).[`visitOtherwise`](ExpressionVisitor.md#visitotherwise)

***

### visitParameterizedType()

> **visitParameterizedType**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`ParameterizedType`](../Types/ParameterizedType.md) |

#### Returns

`TReturn`

#### Inherited from

[`TypeVisitor`](TypeVisitor.md).[`visitParameterizedType`](TypeVisitor.md#visitparameterizedtype)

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

[`StatementVisitor`](StatementVisitor.md).[`visitPrimitiveMethod`](StatementVisitor.md#visitprimitivemethod)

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

[`StatementVisitor`](StatementVisitor.md).[`visitPrint`](StatementVisitor.md#visitprint)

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

[`StatementVisitor`](StatementVisitor.md).[`visitProcedure`](StatementVisitor.md#visitprocedure)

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

[`StatementVisitor`](StatementVisitor.md).[`visitQuery`](StatementVisitor.md#visitquery)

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

[`StatementVisitor`](StatementVisitor.md).[`visitRaise`](StatementVisitor.md#visitraise)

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

[`ExpressionVisitor`](ExpressionVisitor.md).[`visitRangeExpression`](ExpressionVisitor.md#visitrangeexpression)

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

[`StatementVisitor`](StatementVisitor.md).[`visitRecord`](StatementVisitor.md#visitrecord)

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

[`StatementVisitor`](StatementVisitor.md).[`visitRepeat`](StatementVisitor.md#visitrepeat)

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

[`StatementVisitor`](StatementVisitor.md).[`visitReturn`](StatementVisitor.md#visitreturn)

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

[`StatementVisitor`](StatementVisitor.md).[`visitRule`](StatementVisitor.md#visitrule)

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

[`StatementVisitor`](StatementVisitor.md).[`visitSelf`](StatementVisitor.md#visitself)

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

[`ExpressionVisitor`](ExpressionVisitor.md).[`visitSend`](ExpressionVisitor.md#visitsend)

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

[`StatementVisitor`](StatementVisitor.md).[`visitSequence`](StatementVisitor.md#visitsequence)

***

### visitSimpleType()

> **visitSimpleType**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`SimpleType`](../Types/SimpleType.md) |

#### Returns

`TReturn`

#### Inherited from

[`TypeVisitor`](TypeVisitor.md).[`visitSimpleType`](TypeVisitor.md#visitsimpletype)

***

### visitStringOperation()

> **visitStringOperation**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`StringOperation`](../Operators/StringOperation.md) |

#### Returns

`TReturn`

#### Inherited from

[`OperationVisitor`](OperationVisitor.md).[`visitStringOperation`](OperationVisitor.md#visitstringoperation)

***

### visitStringPrimitive()

> **visitStringPrimitive**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`StringPrimitive`](../Literals/StringPrimitive.md) |

#### Returns

`TReturn`

#### Inherited from

[`PrimitiveVisitor`](PrimitiveVisitor.md).[`visitStringPrimitive`](PrimitiveVisitor.md#visitstringprimitive)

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

[`StatementVisitor`](StatementVisitor.md).[`visitStructure`](StatementVisitor.md#visitstructure)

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

[`StatementVisitor`](StatementVisitor.md).[`visitSuper`](StatementVisitor.md#visitsuper)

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

[`StatementVisitor`](StatementVisitor.md).[`visitSwitch`](StatementVisitor.md#visitswitch)

***

### visitSymbolPrimitive()

> **visitSymbolPrimitive**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`SymbolPrimitive`](../Literals/SymbolPrimitive.md) |

#### Returns

`TReturn`

#### Inherited from

[`PrimitiveVisitor`](PrimitiveVisitor.md).[`visitSymbolPrimitive`](PrimitiveVisitor.md#visitsymbolprimitive)

***

### visitTest()

> **visitTest**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Test`](Test.md) |

#### Returns

`TReturn`

#### Inherited from

[`TestingVisitor`](TestingVisitor.md).[`visitTest`](TestingVisitor.md#visittest)

***

### visitTestGroup()

> **visitTestGroup**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`TestGroup`](TestGroup.md) |

#### Returns

`TReturn`

#### Inherited from

[`TestingVisitor`](TestingVisitor.md).[`visitTestGroup`](TestingVisitor.md#visittestgroup)

***

### visitTruth()

> **visitTruth**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Truth`](Truth.md) |

#### Returns

`TReturn`

#### Inherited from

[`TestingVisitor`](TestingVisitor.md).[`visitTruth`](TestingVisitor.md#visittruth)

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

[`StatementVisitor`](StatementVisitor.md).[`visitTry`](StatementVisitor.md#visittry)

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

[`ExpressionVisitor`](ExpressionVisitor.md).[`visitTupleExpr`](ExpressionVisitor.md#visittupleexpr)

***

### visitTuplePattern()

> **visitTuplePattern**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`TuplePattern`](../Patterns/TuplePattern.md) |

#### Returns

`TReturn`

#### Inherited from

[`PatternVisitor`](PatternVisitor.md).[`visitTuplePattern`](PatternVisitor.md#visittuplepattern)

***

### visitTupleType()

> **visitTupleType**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`TupleType`](../Types/TupleType.md) |

#### Returns

`TReturn`

#### Inherited from

[`TypeVisitor`](TypeVisitor.md).[`visitTupleType`](TypeVisitor.md#visittupletype)

***

### visitTypeAlias()

> **visitTypeAlias**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`TypeAlias`](../Types/TypeAlias.md) |

#### Returns

`TReturn`

#### Inherited from

[`TypeVisitor`](TypeVisitor.md).[`visitTypeAlias`](TypeVisitor.md#visittypealias)

***

### visitTypeApplication()

> **visitTypeApplication**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`TypeApplication`](../Types/TypeApplication.md) |

#### Returns

`TReturn`

#### Inherited from

[`TypeVisitor`](TypeVisitor.md).[`visitTypeApplication`](TypeVisitor.md#visittypeapplication)

***

### visitTypeCast()

> **visitTypeCast**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`TypeCast`](../Types/TypeCast.md) |

#### Returns

`TReturn`

#### Inherited from

[`TypeVisitor`](TypeVisitor.md).[`visitTypeCast`](TypeVisitor.md#visittypecast)

***

### visitTypeClass()

> **visitTypeClass**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`TypeClass`](../Declarations/TypeClass.md) |

#### Returns

`TReturn`

#### Inherited from

[`TypeClassVisitor`](TypeClassVisitor.md).[`visitTypeClass`](TypeClassVisitor.md#visittypeclass)

***

### visitTypePattern()

> **visitTypePattern**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`TypePattern`](../Patterns/TypePattern.md) |

#### Returns

`TReturn`

#### Inherited from

[`PatternVisitor`](PatternVisitor.md).[`visitTypePattern`](PatternVisitor.md#visittypepattern)

***

### visitTypeSignature()

> **visitTypeSignature**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`TypeSignature`](../Types/TypeSignature.md) |

#### Returns

`TReturn`

#### Inherited from

[`TypeVisitor`](TypeVisitor.md).[`visitTypeSignature`](TypeVisitor.md#visittypesignature)

***

### visitTypeVar()

> **visitTypeVar**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`TypeVar`](../Types/TypeVar.md) |

#### Returns

`TReturn`

#### Inherited from

[`TypeVisitor`](TypeVisitor.md).[`visitTypeVar`](TypeVisitor.md#visittypevar)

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

[`StatementVisitor`](StatementVisitor.md).[`visitUnguardedBody`](StatementVisitor.md#visitunguardedbody)

***

### visitUnifyOperation()

> **visitUnifyOperation**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`UnifyOperation`](../Logic/UnifyOperation.md) |

#### Returns

`TReturn`

#### Inherited from

[`OperationVisitor`](OperationVisitor.md).[`visitUnifyOperation`](OperationVisitor.md#visitunifyoperation)

***

### visitUnionPattern()

> **visitUnionPattern**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`UnionPattern`](../Patterns/UnionPattern.md) |

#### Returns

`TReturn`

#### Inherited from

[`PatternVisitor`](PatternVisitor.md).[`visitUnionPattern`](PatternVisitor.md#visitunionpattern)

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

[`StatementVisitor`](StatementVisitor.md).[`visitVariable`](StatementVisitor.md#visitvariable)

***

### visitVariablePattern()

> **visitVariablePattern**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`VariablePattern`](../Patterns/VariablePattern.md) |

#### Returns

`TReturn`

#### Inherited from

[`PatternVisitor`](PatternVisitor.md).[`visitVariablePattern`](PatternVisitor.md#visitvariablepattern)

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

[`StatementVisitor`](StatementVisitor.md).[`visitWhile`](StatementVisitor.md#visitwhile)

***

### visitWildcardPattern()

> **visitWildcardPattern**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`WildcardPattern`](../Patterns/WildcardPattern.md) |

#### Returns

`TReturn`

#### Inherited from

[`PatternVisitor`](PatternVisitor.md).[`visitWildcardPattern`](PatternVisitor.md#visitwildcardpattern)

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

[`ExpressionVisitor`](ExpressionVisitor.md).[`visitYield`](ExpressionVisitor.md#visityield)
