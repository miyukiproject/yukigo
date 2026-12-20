/**
 * Where an entity keeps its constructors, among its methods: no identifier can
 * spell it, so no message reaches them.
 */
export const CONSTRUCTOR = "<constructor>";

export const constructorKey = (arity: number, signature?: string): string => methodKey(CONSTRUCTOR, arity, signature);

/**
 * Where a method is kept among its holder's methods: `selector/arity`, and
 * `selector/arity:signature` for an overload the language tells apart by
 * parameter types (`Method.signature`).
 */
export const methodKey = (selector: string, arity: number, signature?: string): string =>
  signature === undefined ? `${selector}/${arity}` : `${selector}/${arity}:${signature}`;
