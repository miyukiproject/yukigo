# Class: LiteralPattern

Represents a pattern that matches an exact literal value.

## Extends

- `NamedPattern`\<[`LiteralPrimitive`](../Other/LiteralPrimitive.md)\>

## Constructors

### Constructor

> **new LiteralPattern**(`name`, `loc?`): `LiteralPattern`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `name` | [`LiteralPrimitive`](../Other/LiteralPrimitive.md) |
| `loc?` | [`SourceLocation`](../Other/SourceLocation.md) |

#### Returns

`LiteralPattern`

#### Inherited from

`NamedPattern<LiteralPrimitive>.constructor`

## Properties

| Property | Type |
| ------ | ------ |
| <a id="name"></a> `name` | [`LiteralPrimitive`](../Other/LiteralPrimitive.md) |

## Accessors

### jsonType

#### Get Signature

> **get** `protected` **jsonType**(): `"LiteralPattern"`

##### Returns

`"LiteralPattern"`

#### Overrides

`NamedPattern.jsonType`

## Methods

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

`NamedPattern.dispatchVisit`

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

`NamedPattern.getMetadata`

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

`NamedPattern.hasMetadata`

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

`NamedPattern.is`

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

`NamedPattern.setMetadata`

***

### toString()

> **toString**(): `string`

#### Returns

`string`

#### Overrides

`NamedPattern.toString`
