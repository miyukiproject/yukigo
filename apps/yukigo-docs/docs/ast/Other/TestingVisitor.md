# Interface: TestingVisitor\<TReturn\>

## Extended by

- [`StrictVisitor`](StrictVisitor.md)

## Type Parameters

| Type Parameter |
| ------ |
| `TReturn` |

## Methods

### visitAssert()

> **visitAssert**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Assert`](Assert.md) |

#### Returns

`TReturn`

***

### visitEquality()

> **visitEquality**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Equality`](Equality.md) |

#### Returns

`TReturn`

***

### visitFailure()

> **visitFailure**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Failure`](Failure.md) |

#### Returns

`TReturn`

***

### visitTest()

> **visitTest**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Test`](Test.md) |

#### Returns

`TReturn`

***

### visitTestGroup()

> **visitTestGroup**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`TestGroup`](TestGroup.md) |

#### Returns

`TReturn`

***

### visitTruth()

> **visitTruth**(`node`): `TReturn`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | [`Truth`](Truth.md) |

#### Returns

`TReturn`
