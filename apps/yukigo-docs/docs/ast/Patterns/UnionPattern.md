# Class: UnionPattern

Represents a union of patterns, matching if any of the sub-patterns match.

## Extends

- `ListBasedPattern`

## Constructors

### Constructor

> **new UnionPattern**(`elements`, `loc?`): `UnionPattern`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `elements` | [`Pattern`](../Other/Pattern.md)[] |
| `loc?` | [`SourceLocation`](../Other/SourceLocation.md) |

#### Returns

`UnionPattern`

#### Inherited from

`ListBasedPattern.constructor`

## Accessors

### jsonType

#### Get Signature

> **get** `protected` **jsonType**(): `"UnionPattern"`

##### Returns

`"UnionPattern"`

#### Overrides

`ListBasedPattern.jsonType`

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

`ListBasedPattern.dispatchVisit`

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

`ListBasedPattern.getMetadata`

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

`ListBasedPattern.hasMetadata`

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

`ListBasedPattern.is`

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

`ListBasedPattern.setMetadata`

***

### toString()

> **toString**(): `string`

#### Returns

`string`

#### Overrides

`ListBasedPattern.toString`
