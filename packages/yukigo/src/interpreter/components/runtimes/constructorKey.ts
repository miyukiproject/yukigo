/**
 * Where an entity keeps its constructors, among its methods: no identifier can
 * spell it, so no message reaches them.
 */
export const CONSTRUCTOR = "<constructor>";

export const constructorKey = (arity: number): string => `${CONSTRUCTOR}/${arity}`;
