import type { List } from "wollok-ts/dist/extensions.js";
import { Mixin, type Node, type ParameterizedType } from "wollok-ts/dist/model.js";

/**
 * yukigo keeps every Wollok entity in a single flat scope, so a fully
 * qualified reference (`wollok.lang.Exception`) resolves to its simple name.
 */
export const simpleName = (name: string): string =>
  name.slice(name.lastIndexOf(".") + 1);

/** Names of the mixins declared anywhere under `root`. */
export const declaredMixins = (root: Node): Set<string> =>
  new Set(
    root.descendants.flatMap((node) =>
      node instanceof Mixin ? [node.name] : [],
    ),
  );

export interface Supertypes {
  superclass?: ParameterizedType;
  /** In the order they were written, which is Wollok's lookup order. */
  mixins: ParameterizedType[];
}

/**
 * Splits what a module inherits from into its superclass and its mixins.
 * References are not linked yet, so a supertype is a mixin when a mixin with
 * that name is declared.
 */
export const splitSupertypes = (
  supertypes: List<ParameterizedType>,
  mixinNames: ReadonlySet<string>,
): Supertypes => {
  const isMixin = (type: ParameterizedType): boolean =>
    mixinNames.has(simpleName(type.reference.name));
  return {
    superclass: supertypes.find((type) => !isMixin(type)),
    mixins: supertypes.filter(isMixin),
  };
};
