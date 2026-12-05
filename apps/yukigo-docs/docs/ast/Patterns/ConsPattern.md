# Class: ConsPattern

Represents a pattern matching the head and tail of a list (x:xs).

## Extends

- `BinaryPattern`

## Constructors

### Constructor

> **new ConsPattern**(`left`, `right`, `loc?`): `ConsPattern`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `left` | [`Pattern`](../Other/Pattern.md) |
| `right` | [`Pattern`](../Other/Pattern.md) |
| `loc?` | [`SourceLocation`](../Other/SourceLocation.md) |

#### Returns

`ConsPattern`

#### Inherited from

`BinaryPattern.constructor`

## Accessors

### jsonType

#### Get Signature

> **get** `protected` **jsonType**(): `"ConsPattern"`

##### Returns

`"ConsPattern"`

#### Overrides

`BinaryPattern.jsonType`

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

`BinaryPattern.dispatchVisit`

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

`BinaryPattern.getMetadata`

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

`BinaryPattern.hasMetadata`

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

`BinaryPattern.is`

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

`BinaryPattern.setMetadata`

***

### toString()

> **toString**(): `string`

#### Returns

`string`

#### Overrides

`BinaryPattern.toString`
