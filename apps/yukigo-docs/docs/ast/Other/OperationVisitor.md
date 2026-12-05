# Interface: OperationVisitor\<TReturn\>

## Extended by

- [`StrictVisitor`](StrictVisitor.md)

## Type Parameters

| Type Parameter |
| ------ |
| `TReturn` |

## Methods

### visitArithmeticBinaryOperation()

> **visitArithmeticBinaryOperation**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`ArithmeticBinaryOperation`](../Operators/ArithmeticBinaryOperation.md) |

#### Returns

`TReturn`

***

### visitArithmeticUnaryOperation()

> **visitArithmeticUnaryOperation**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`ArithmeticUnaryOperation`](../Operators/ArithmeticUnaryOperation.md) |

#### Returns

`TReturn`

***

### visitAssignOperation()

> **visitAssignOperation**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`AssignOperation`](../Operators/AssignOperation.md) |

#### Returns

`TReturn`

***

### visitBitwiseBinaryOperation()

> **visitBitwiseBinaryOperation**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`BitwiseBinaryOperation`](../Operators/BitwiseBinaryOperation.md) |

#### Returns

`TReturn`

***

### visitBitwiseUnaryOperation()

> **visitBitwiseUnaryOperation**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`BitwiseUnaryOperation`](../Operators/BitwiseUnaryOperation.md) |

#### Returns

`TReturn`

***

### visitComparisonOperation()

> **visitComparisonOperation**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`ComparisonOperation`](../Operators/ComparisonOperation.md) |

#### Returns

`TReturn`

***

### visitListBinaryOperation()

> **visitListBinaryOperation**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`ListBinaryOperation`](../Operators/ListBinaryOperation.md) |

#### Returns

`TReturn`

***

### visitListUnaryOperation()

> **visitListUnaryOperation**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`ListUnaryOperation`](../Operators/ListUnaryOperation.md) |

#### Returns

`TReturn`

***

### visitLogicalBinaryOperation()

> **visitLogicalBinaryOperation**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`LogicalBinaryOperation`](../Operators/LogicalBinaryOperation.md) |

#### Returns

`TReturn`

***

### visitLogicalUnaryOperation()

> **visitLogicalUnaryOperation**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`LogicalUnaryOperation`](../Operators/LogicalUnaryOperation.md) |

#### Returns

`TReturn`

***

### visitStringOperation()

> **visitStringOperation**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`StringOperation`](../Operators/StringOperation.md) |

#### Returns

`TReturn`

***

### visitUnifyOperation()

> **visitUnifyOperation**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`UnifyOperation`](../Logic/UnifyOperation.md) |

#### Returns

`TReturn`
