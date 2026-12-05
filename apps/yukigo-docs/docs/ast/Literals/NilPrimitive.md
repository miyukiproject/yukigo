# Class: NilPrimitive

Generic null/undefined primitive

## Extends

- `BasePrimitive`\<`undefined` \| `null`\>

## Constructors

### Constructor

> **new NilPrimitive**(`value`, `loc?`): `NilPrimitive`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `null` \| `undefined` |
| `loc?` | [`SourceLocation`](../Other/SourceLocation.md) |

#### Returns

`NilPrimitive`

#### Inherited from

BasePrimitive\<undefined \| null\>.constructor

## Properties

| Property | Type |
| ------ | ------ |
| <a id="value"></a> `value` | `null` \| `undefined` |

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

#### Inherited from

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
