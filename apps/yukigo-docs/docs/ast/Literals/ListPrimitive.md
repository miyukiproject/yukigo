# Class: ListPrimitive

Represent lists - generic uniform variable-size collection of elements. Lists typically map to arrays, lists or sequence-like structures.

## Extends

- `BasePrimitive`\<[`Expression`](../Other/Expression.md)[]\>

## Constructors

### Constructor

> **new ListPrimitive**(`value`, `loc?`): `ListPrimitive`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | [`Expression`](../Other/Expression.md)[] |
| `loc?` | [`SourceLocation`](../Other/SourceLocation.md) |

#### Returns

`ListPrimitive`

#### Inherited from

`BasePrimitive<Expression[]>.constructor`

## Properties

| Property | Type |
| ------ | ------ |
| <a id="value"></a> `value` | [`Expression`](../Other/Expression.md)[] |

## Accessors

### jsonType

#### Get Signature

> **get** `protected` **jsonType**(): [`YukigoPrimitive`](../Other/YukigoPrimitive.md)

The string identifier for JSON serialization (ex: "YuNumber")

##### Returns

[`YukigoPrimitive`](../Other/YukigoPrimitive.md)

#### Overrides

`BasePrimitive.jsonType`

## Methods

### accept()

> **accept**\<`R`\>(`visitor`): `R`

#### Type Parameters

| Type Parameter |
| ------ |
| `R` |

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `visitor` | [`Visitor`](../Other/Visitor.md)\<`R`\> |

#### Returns

`R`

#### Overrides

`BasePrimitive.accept`

***

### dispatchVisit()

> `protected` **dispatchVisit**\<`R`\>(`visitor`, `callback?`): `R`

#### Type Parameters

| Type Parameter |
| ------ |
| `R` |

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `visitor` | [`Visitor`](../Other/Visitor.md)\<`R`\> |
| `callback?` | (`node`) => `R` |

#### Returns

`R`

#### Inherited from

`BasePrimitive.dispatchVisit`

***

### equals()

> **equals**(`other`): `boolean`

Generic equality check.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `other` | [`Primitive`](../Other/Primitive.md) |

#### Returns

`boolean`

#### Overrides

`BasePrimitive.equals`

***

### getMetadata()

> **getMetadata**(`key`): `unknown`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `key` | `string` |

#### Returns

`unknown`

#### Inherited from

`BasePrimitive.getMetadata`

***

### hasMetadata()

> **hasMetadata**(`key`): `boolean`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `key` | `string` |

#### Returns

`boolean`

#### Inherited from

`BasePrimitive.hasMetadata`

***

### is()

> **is**\<`T`\>(`nodeType`): `this is T`

#### Type Parameters

| Type Parameter |
| ------ |
| `T` *extends* `ASTNode` |

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `nodeType` | (...`args`) => `T` |

#### Returns

`this is T`

#### Inherited from

`BasePrimitive.is`

***

### setMetadata()

> **setMetadata**(`key`, `value`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `key` | `string` |
| `value` | `unknown` |

#### Returns

`void`

#### Inherited from

`BasePrimitive.setMetadata`
