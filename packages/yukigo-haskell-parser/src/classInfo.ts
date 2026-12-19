/**
 * What lowering needs of a type class: on which parameter each method
 * dispatches, and the methods it defines by default.
 */
import {
  type AST,
  type Function,
  ListType,
  ParameterizedType,
  SimpleType,
  TupleType,
  type Type,
  TypeApplication,
  TypeClass,
  TypeVar,
} from "yukigo-ast";

export interface ClassInfo {
  /** Each method's dispatch position, or undefined when only its result has the class's type. */
  readonly positions: ReadonlyMap<string, number | undefined>;
  /** The default methods, each as the functions of its equations. */
  readonly defaults: ReadonlyMap<string, readonly Function[]>;
  /** Whether the class variable is a type constructor, applied in the signatures: `f a` in `Functor f`. */
  readonly ofConstructors: boolean;
}

export type Classes = ReadonlyMap<string, ClassInfo>;

/** The types `type` is made of. */
const parts = (type: Type): Type[] => {
  if (type instanceof TypeApplication) {
    return [type.functionType, type.argument];
  }
  if (type instanceof ListType) {
    return [type.values];
  }
  if (type instanceof TupleType) {
    return type.values;
  }
  return type instanceof ParameterizedType ? [...type.inputs, type.returnType] : [];
};

/** Whether `type` is the type variable `variable`. */
const isVariable = (type: Type, variable: string): boolean =>
  (type instanceof SimpleType || type instanceof TypeVar) && type.value === variable;

/** Whether `type` has the type variable `variable` anywhere. */
const mentions = (type: Type, variable: string): boolean =>
  isVariable(type, variable) || parts(type).some((part) => mentions(part, variable));

/**
 * The first parameter whose type has the class variable: `area :: a -> Int`
 * dispatches on 0, `holds :: Int -> a -> Bool` on 1. Undefined when only the
 * result has it, as `mempty :: a`.
 */
export const dispatchPosition = (signature: Type, variable: string): number | undefined => {
  const inputs = signature instanceof ParameterizedType ? signature.inputs : [];
  const index = inputs.findIndex((input) => mentions(input, variable));
  return index < 0 ? undefined : index;
};

/** Whether `variable` is applied to a type somewhere in `type`, as `f` in `f a`. */
const applies = (type: Type, variable: string): boolean =>
  (type instanceof TypeApplication && isVariable(type.functionType, variable)) ||
  parts(type).some((part) => applies(part, variable));

const classInfo = (node: TypeClass): ClassInfo => {
  const variable = node.variable.value;
  const defaults = new Map<string, Function[]>();
  for (const func of node.defaults) {
    const name = func.identifier.value;
    defaults.set(name, [...(defaults.get(name) ?? []), func]);
  }
  return {
    positions: new Map(node.signatures.map((sig) => [sig.identifier.value, dispatchPosition(sig.body, variable)])),
    defaults,
    ofConstructors: node.signatures.some((sig) => applies(sig.body, variable)),
  };
};

/** The classes the declarations define, by name. */
export const collectClasses = (nodes: AST): Map<string, ClassInfo> =>
  new Map(nodes.filter((node) => node instanceof TypeClass).map((node) => [node.name.value, classInfo(node)]));
