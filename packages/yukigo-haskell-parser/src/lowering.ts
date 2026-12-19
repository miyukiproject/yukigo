/**
 * From the parsed Haskell declarations to the yukigo AST the core runs:
 * instances become equations of overloaded functions, `deriving Show` adds
 * a `show` equation, and a program's instances extend the prelude's (G7).
 */
import {
  Application,
  type AST,
  type ASTNode,
  Equation,
  Function,
  Instance,
  NativeBody,
  type Pattern,
  Record as RecordNode,
  Return,
  Sequence,
  SimpleType,
  SymbolPrimitive,
  type Type,
  TypeApplication,
  TypePattern,
  UnguardedBody,
  VariablePattern,
} from "yukigo-ast";
import { type ClassInfo, type Classes, collectClasses } from "./classInfo.js";
import { instanceTypeName } from "./typechecker/classes.js";
import { instanceMethodName } from "./typechecker/resultMethods.js";
import { PRIM_ARITY } from "./prims.js";
import { groupFunctionDeclarations } from "./utils/helpers.js";
import { typeMappings } from "./utils/types.js";

const symbol = (name: string): SymbolPrimitive => new SymbolPrimitive(name);

/** `name x... = <native>`: a prim of the prelude. */
export const primFunction = (name: string): Function => {
  const params = Array.from({ length: PRIM_ARITY[name] ?? 1 }, (_, i) => new VariablePattern(symbol(`x${i}`)));
  return new Function(symbol(name), [new Equation(params, new NativeBody(undefined, name))]);
};

/** The type a `TypePattern` checks at run time: `Int` is a `Number` there. */
const resolveYukigoType = (t: Type): Type => {
  if (t instanceof SimpleType && t.value in typeMappings) {
    return new SimpleType(typeMappings[t.value].replace(/^Yu/, ""), t.constraints, t.loc);
  }
  return t;
};

/**
 * The type an instance's equations require. For a class of type constructors
 * (`instance Functor Maybe`) it is applied to an argument, so the type checker
 * reads `Maybe a`; at run time a value matches by its constructor anyway.
 */
const patternType = (type: Type, info: ClassInfo | undefined): Type => {
  const resolved = resolveYukigoType(type);
  return info?.ofConstructors === true ? new TypeApplication(resolved, new SimpleType("a", [])) : resolved;
};

/** `patterns` with the one at `position` also requiring the instance's type. */
const typedAt = (patterns: Pattern[], position: number | undefined, type: Type): Pattern[] =>
  patterns.map((pattern, i) => (i === position ? new TypePattern(type, pattern) : pattern));

/**
 * An instance's functions, with the class's defaults for those it does not
 * define. Each equation requires the instance's type on the parameter the
 * class's signature dispatches on: the first, for a class it does not know.
 */
const instanceFunctions = (instance: Instance, classes: Classes): Function[] => {
  const info = classes.get(instance.className.value);
  const yukigoType = patternType(instance.type, info);
  const own = instance.functions.filter((func) => func instanceof Function);
  const defined = new Set(own.map((func) => func.identifier.value));
  const defaults = [...(info?.defaults ?? [])].filter(([name]) => !defined.has(name)).flatMap(([, funcs]) => funcs);
  return [...own, ...defaults].map((func) =>
    info !== undefined && isResultMethod(info, func.identifier.value)
      ? resultMethodFunction(func, instance)
      : dispatchedFunction(func, info === undefined ? 0 : info.positions.get(func.identifier.value), yukigoType),
  );
};

/** Whether a method's class variable is only in its result, so it cannot dispatch on an argument. */
const isResultMethod = (info: ClassInfo, method: string): boolean =>
  info.positions.has(method) && info.positions.get(method) === undefined;

/** A method dispatched by its argument at `position`: each equation requires the instance's type there. */
const dispatchedFunction = (func: Function, position: number | undefined, type: Type): Function =>
  new Function(
    func.identifier,
    func.equations.map((eq) => new Equation(typedAt(eq.patterns, position, type), eq.body, eq.returnExpr, eq.loc)),
    func.loc,
  );

/** A method dispatched by its result: a function of its own per instance, which the type checker picks. */
const resultMethodFunction = (func: Function, instance: Instance): Function =>
  new Function(
    symbol(instanceMethodName(func.identifier.value, instanceTypeName(instance.type))),
    func.equations,
    func.loc,
  );

/** The type a record declares, applied to its parameters: `T a`. */
const recordType = (node: RecordNode): Type =>
  node.parameters.reduce<Type>(
    (applied, parameter) => new TypeApplication(applied, new SimpleType(parameter.value, [])),
    new SimpleType(node.name.value, []),
  );

/** `show x = showData x` on the record's type, when it derives `Show`. */
const derivedFunctions = (node: RecordNode): Function[] => {
  if (!(node.deriving ?? []).some((name) => name.value === "Show")) {
    return [];
  }
  const answer = new Return(new Application(symbol("showData"), symbol("x")));
  const equation = new Equation(
    [new TypePattern(recordType(node), new VariablePattern(symbol("x")))],
    new UnguardedBody(new Sequence([answer])),
    answer,
  );
  return [new Function(symbol("show"), [equation])];
};

/** The program after lowering, the names of the functions its instances define, and the classes it knows. */
export interface Lowered {
  ast: AST;
  instanceMethods: ReadonlySet<string>;
  classes: Classes;
}

/** The functions an instance or a derived record adds to its class's methods. */
const methodsOf = (node: ASTNode, classes: Classes): Function[] | undefined => {
  if (node instanceof Instance) {
    return instanceFunctions(node, classes);
  }
  return node instanceof RecordNode ? derivedFunctions(node) : undefined;
};

/**
 * Instances become overloaded functions, placed first, the last instance of
 * the source tried first; equations of one function are grouped.
 */
export const lower = (nodes: AST, inherited: Classes = new Map()): Lowered => {
  const classes = new Map([...inherited, ...collectClasses(nodes)]);
  const instances: Function[] = [];
  const rest: AST = [];
  for (const node of nodes) {
    const methods = methodsOf(node, classes);
    if (methods !== undefined) {
      instances.unshift(...methods.reverse());
    }
    // An instance stays, without its functions, as a declaration for the type checker.
    rest.push(node instanceof Instance ? new Instance(node.className, node.type, [], node.loc).withContext(node.context) : node);
  }
  const instanceMethods = new Set(instances.map((func) => func.identifier.value));
  return { ast: groupFunctionDeclarations([...instances, ...rest]), instanceMethods, classes };
};

/**
 * G7: a method the program's instances define keeps the prelude's equations
 * after its own, so `instance Show Color` leaves `show 3` working. A plain
 * function of the program still replaces the prelude's.
 */
export const withPreludeEquations = ({ ast, instanceMethods }: Lowered, prelude: AST): AST => {
  const preludeFunctions = new Map(
    prelude.filter((node) => node instanceof Function).map((func) => [func.identifier.value, func]),
  );
  return ast.map((node) => {
    const inherited = node instanceof Function && instanceMethods.has(node.identifier.value)
      ? preludeFunctions.get(node.identifier.value)
      : undefined;
    return inherited === undefined || !(node instanceof Function)
      ? node
      : new Function(node.identifier, [...node.equations, ...inherited.equations], node.loc);
  });
};
