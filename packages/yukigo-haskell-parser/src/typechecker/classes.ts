/** What the type checker knows of type classes: their instances and superclasses. */
import { ListType, SimpleType, type Type as YukigoType, TypeApplication } from "yukigo-ast";
import { typeMappings, YUTYPES } from "../utils/types.js";

/** The name the checker gives the type of an instance: its constructor, as `Maybe` for `Maybe a`. */
export const instanceTypeName = (type: YukigoType): string => {
  if (type instanceof TypeApplication) {
    return instanceTypeName(type.functionType);
  }
  if (type instanceof SimpleType) {
    return typeMappings[type.value] ?? type.value;
  }
  return type instanceof ListType ? YUTYPES.List : "YuUnknown";
};

/** Records that `typeName` is an instance of `className`. */
export const addInstance = (classes: Map<string, string[]>, className: string, typeName: string): void => {
  const instances = classes.get(className) ?? [];
  classes.set(className, instances);
  if (!instances.includes(typeName)) {
    instances.push(typeName);
  }
};

/** An error for each instance of a class whose type is not an instance of a superclass too. */
export const missingSuperclassInstances = (
  classes: ReadonlyMap<string, readonly string[]>,
  superclasses: ReadonlyMap<string, readonly string[]>,
): string[] =>
  [...superclasses].flatMap(([className, supers]) =>
    (classes.get(className) ?? []).flatMap((typeName) =>
      supers
        .filter((superclass) => !(classes.get(superclass) ?? []).includes(typeName))
        .map((superclass) => `Instance '${className} ${typeName}' needs an instance '${superclass} ${typeName}'`),
    ),
  );
