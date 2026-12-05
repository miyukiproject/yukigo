# Class: WildcardPattern

Represents a wildcard pattern (_), which matches anything and discards the value.

## Example

```ts
const _ x = x
```

## Extends

- `BasePattern`

## Constructors

### Constructor

> **new WildcardPattern**(`loc?`, `metadata?`): `WildcardPattern`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `loc?` | [`SourceLocation`](../Other/SourceLocation.md) |
| `metadata?` | [`Metadata`](../Other/Metadata.md) |

#### Returns

`WildcardPattern`

#### Inherited from

`BasePattern.constructor`

## Accessors

### jsonType

#### Get Signature

> **get** `protected` **jsonType**(): `"WildcardPattern"`

##### Returns

`"WildcardPattern"`

#### Overrides

`BasePattern.jsonType`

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

`BasePattern.dispatchVisit`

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

`BasePattern.getMetadata`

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

`BasePattern.hasMetadata`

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

`BasePattern.is`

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

`BasePattern.setMetadata`

***

### toString()

> **toString**(): `string`

#### Returns

`string`

#### Overrides

`BasePattern.toString`
