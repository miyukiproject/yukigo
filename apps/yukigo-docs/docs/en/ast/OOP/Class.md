# Class: Class

Represents a class definition, a blueprint for objects.

## Example

```ts
class Bird inherits Animal { ... }
```

## Constructors

### Constructor

> **new Class**(`options`, `loc?`): `Class`

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `options` | [`ClassOptions`](ClassOptions.md) |
| `loc?` | [`SourceLocation`](../Other/SourceLocation.md) |

#### Returns

`Class`

#### Overrides

`ASTNode.constructor`
