# Class: Assert

## Constructors

### Constructor

> **new Assert**(`negated`, `body`, `loc?`): `Assert`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `negated` | [`Expression`](Expression.md) |
| `body` | [`Assertion`](Assertion.md) |
| `loc?` | [`SourceLocation`](SourceLocation.md) |

#### Returns

`Assert`

#### Overrides

`ASTNode.constructor`

## Properties

| Property | Type |
| ------ | ------ |
| <a id="body"></a> `body` | [`Assertion`](Assertion.md) |
| <a id="negated"></a> `negated` | [`Expression`](Expression.md) |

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
| `visitor` | [`Visitor`](Visitor.md)\<`R`\> |
| `callback?` | (`node`) => `R` |

#### Returns

`R`

#### Inherited from

`ASTNode.dispatchVisit`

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

`ASTNode.getMetadata`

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

`ASTNode.hasMetadata`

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

`ASTNode.is`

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

`ASTNode.setMetadata`
