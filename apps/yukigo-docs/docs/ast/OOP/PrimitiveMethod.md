# Class: PrimitiveMethod

Declaration of custom primitive operators - also known as operator overriding.

## Example

```ts
def ==(other)
end
def hash
end
```

## Constructors

### Constructor

> **new PrimitiveMethod**(`operator`, `equations`, `loc`): `PrimitiveMethod`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `operator` | [`Operator`](../Other/Operator.md) |
| `equations` | [`Equation`](../Declarations/Equation.md)[] |
| `loc` | [`SourceLocation`](../Other/SourceLocation.md) |

#### Returns

`PrimitiveMethod`

#### Overrides

`ASTNode.constructor`

## Properties

| Property | Type |
| ------ | ------ |
| <a id="equations"></a> `equations` | [`Equation`](../Declarations/Equation.md)[] |
| <a id="operator"></a> `operator` | [`Operator`](../Other/Operator.md) |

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
