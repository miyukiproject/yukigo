# Class: TypePattern

Represents a pattern matching a value by its type.

## Extends

- `BasePattern`

## Constructors

### Constructor

> **new TypePattern**(`targetType`, `innerPattern?`, `loc?`): `TypePattern`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `targetType` | [`Type`](../Other/Type.md) |
| `innerPattern?` | [`Pattern`](../Other/Pattern.md) |
| `loc?` | [`SourceLocation`](../Other/SourceLocation.md) |

#### Returns

`TypePattern`

#### Overrides

`BasePattern.constructor`

## Accessors

### jsonType

#### Get Signature

> **get** `protected` **jsonType**(): `"TypePattern"`

##### Returns

`"TypePattern"`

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
