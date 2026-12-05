# Class: ConstructorPattern

Represents a pattern matching a specific data constructor.

## Example

```ts
safeDiv (Just x) y = x / y
```

## Extends

- `ArgsPattern`

## Constructors

### Constructor

> **new ConstructorPattern**(`identifier`, `args`, `loc?`): `ConstructorPattern`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `identifier` | [`SymbolPrimitive`](../Literals/SymbolPrimitive.md) |
| `args` | [`Pattern`](../Other/Pattern.md)[] |
| `loc?` | [`SourceLocation`](../Other/SourceLocation.md) |

#### Returns

`ConstructorPattern`

#### Inherited from

`ArgsPattern.constructor`

## Accessors

### jsonType

#### Get Signature

> **get** `protected` **jsonType**(): `"ConstructorPattern"`

##### Returns

`"ConstructorPattern"`

#### Overrides

`ArgsPattern.jsonType`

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

`ArgsPattern.dispatchVisit`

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

`ArgsPattern.getMetadata`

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

`ArgsPattern.hasMetadata`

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

`ArgsPattern.is`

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

`ArgsPattern.setMetadata`

***

### toString()

> **toString**(): `string`

#### Returns

`string`

#### Overrides

`ArgsPattern.toString`
