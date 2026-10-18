# Interface: ClassOptions

Options for constructing a [Class](Class.md).

## Properties

| Property | Type | Description |
| ------ | ------ | ------ |
| <a id="expression"></a> `expression` | [`Expression`](../Other/Expression.md) | The class body. |
| <a id="extendssymbol"></a> `extendsSymbol?` | [`SymbolPrimitive`](../Literals/SymbolPrimitive.md) | The optional superclass name. |
| <a id="identifier"></a> `identifier` | [`SymbolPrimitive`](../Literals/SymbolPrimitive.md) | The class name. |
| <a id="implementsnode"></a> `implementsNode?` | [`Implement`](Implement.md) | The optional interface this class implements. |
| <a id="includes"></a> `includes?` | [`SymbolPrimitive`](../Literals/SymbolPrimitive.md)[] | The mixins included by this class. Defaults to an empty list. |
