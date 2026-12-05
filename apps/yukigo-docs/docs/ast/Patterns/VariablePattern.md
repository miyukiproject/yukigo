# Class: VariablePattern

Represents a pattern that matches any value and binds it to a variable.

## Example

```ts
map (\x -> x + 1)
```

## Extends

- `NamedPattern`\<[`SymbolPrimitive`](../Literals/SymbolPrimitive.md)\>

## Constructors

### Constructor

> **new VariablePattern**(`name`, `loc?`): `VariablePattern`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `name` | [`SymbolPrimitive`](../Literals/SymbolPrimitive.md) |
| `loc?` | [`SourceLocation`](../Other/SourceLocation.md) |

#### Returns

`VariablePattern`

#### Inherited from

`NamedPattern<SymbolPrimitive>.constructor`

## Properties

| Property | Type |
| ------ | ------ |
| <a id="name"></a> `name` | [`SymbolPrimitive`](../Literals/SymbolPrimitive.md) |

## Accessors

### jsonType

#### Get Signature

> **get** `protected` **jsonType**(): `"VariablePattern"`

##### Returns

`"VariablePattern"`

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
