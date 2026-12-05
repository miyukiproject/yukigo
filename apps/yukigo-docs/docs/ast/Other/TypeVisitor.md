# Interface: TypeVisitor\<TReturn\>

## Extended by

- [`StrictVisitor`](StrictVisitor.md)

## Type Parameters

| Type Parameter |
| ------ |
| `TReturn` |

## Methods

### visitConstrainedType()

> **visitConstrainedType**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`ConstrainedType`](../Types/ConstrainedType.md) |

#### Returns

`TReturn`

***

### visitConstraint()

> **visitConstraint**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Constraint`](../Types/Constraint.md) |

#### Returns

`TReturn`

***

### visitListType()

> **visitListType**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`ListType`](../Types/ListType.md) |

#### Returns

`TReturn`

***

### visitParameterizedType()

> **visitParameterizedType**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`ParameterizedType`](../Types/ParameterizedType.md) |

#### Returns

`TReturn`

***

### visitSimpleType()

> **visitSimpleType**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`SimpleType`](../Types/SimpleType.md) |

#### Returns

`TReturn`

***

### visitTupleType()

> **visitTupleType**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`TupleType`](../Types/TupleType.md) |

#### Returns

`TReturn`

***

### visitTypeAlias()

> **visitTypeAlias**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`TypeAlias`](../Types/TypeAlias.md) |

#### Returns

`TReturn`

***

### visitTypeApplication()

> **visitTypeApplication**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`TypeApplication`](../Types/TypeApplication.md) |

#### Returns

`TReturn`

***

### visitTypeCast()

> **visitTypeCast**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`TypeCast`](../Types/TypeCast.md) |

#### Returns

`TReturn`

***

### visitTypeSignature()

> **visitTypeSignature**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`TypeSignature`](../Types/TypeSignature.md) |

#### Returns

`TReturn`

***

### visitTypeVar()

> **visitTypeVar**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`TypeVar`](../Types/TypeVar.md) |

#### Returns

`TReturn`
