# Class: Test

## Constructors

### Constructor

> **new Test**(`name`, `body`, `args?`, `loc?`): `Test`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `name` | [`Expression`](Expression.md) |
| `body` | [`Sequence`](../Statements/Sequence.md) |
| `args` | [`Pattern`](Pattern.md)[] |
| `loc?` | [`SourceLocation`](SourceLocation.md) |

#### Returns

`Test`

#### Overrides

`ASTNode.constructor`

## Properties

| Property | Type |
| ------ | ------ |
| <a id="args"></a> `args` | [`Pattern`](Pattern.md)[] |
| <a id="body"></a> `body` | [`Sequence`](../Statements/Sequence.md) |
| <a id="name"></a> `name` | [`Expression`](Expression.md) |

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
