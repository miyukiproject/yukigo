# Abstract Class: TraverseBase

## Implements

- [`BaseVisitor`](BaseVisitor.md)\<`void`\>

## Constructors

### Constructor

> **new TraverseBase**(): `TraverseBase`

#### Returns

`TraverseBase`

## Methods

### fallback()

> `abstract` **fallback**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | `ASTNode` |

#### Returns

`void`

#### Implementation of

[`BaseVisitor`](BaseVisitor.md).[`fallback`](BaseVisitor.md#fallback)

***

### traverseBinary()

> **traverseBinary**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | \{ `left`: `ASTNode`; `right`: `ASTNode`; \} |
| `node.left` | `ASTNode` |
| `node.right` | `ASTNode` |

#### Returns

`void`

***

### traverseCollection()

> **traverseCollection**(`nodes`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `nodes` | `ASTNode`[] |

#### Returns

`void`

***

### traverseUnary()

> **traverseUnary**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | \{ `operand`: `ASTNode`; \} |
| `node.operand` | `ASTNode` |

#### Returns

`void`

***

### visit()

> **visit**(`node`): `void`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `node` | `ASTNode` |

#### Returns

`void`

#### Implementation of

[`BaseVisitor`](BaseVisitor.md).[`visit`](BaseVisitor.md#visit)
