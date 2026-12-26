import {
  AST,
  Function,
  Visitor,
  Return,
  Sequence,
  TestGroup,
  Test,
  Assert,
  ASTNode,
  UnguardedBody,
  NativeBody,
  Import,
} from "yukigo-ast";
import { InferenceEngine, PatternVisitor } from "./inference.js";
import { CoreHM } from "./core.js";
import { DeclarationCollectorVisitor } from "./DeclarationCollector.js";
import { HASKELL_MODULES } from "../modules.js";
import { typeClasses as staticTypeClasses, YUTYPES } from "../utils/types.js";

export interface TypeVar {
  type: "TypeVar";
  id: number;
  name?: string;
  constraints: string[];
}

export interface TypeConstructor {
  type: "TypeConstructor";
  name: string;
  args: Type[];
}
export interface FunctionType {
  type: "TypeConstructor";
  name: YUTYPES.Arrow;
  args: [Type, Type];
}
export interface ListType {
  type: "TypeConstructor";
  name: YUTYPES.List;
  args: [Type];
}
export interface TupleType {
  type: "TypeConstructor";
  name: YUTYPES.Tuple;
  args: Type[];
}

export interface TypeScheme {
  type: "TypeScheme";
  quantifiers: number[];
  body: Type;
  constraints: Map<number, string[]>;
}

export type Type = TypeVar | TypeConstructor;

export type Environment = Map<string, TypeScheme>;

export type Substitution = Map<number, Type>;

export type Result<T> =
  | { success: true; value: T }
  | { success: false; error: string };

export const booleanType: TypeConstructor = {
  type: "TypeConstructor",
  name: YUTYPES.YuBoolean,
  args: [],
};
export const numberType: TypeConstructor = {
  type: "TypeConstructor",
  name: YUTYPES.YuNumber,
  args: [],
};
export const charType: TypeConstructor = {
  type: "TypeConstructor",
  name: YUTYPES.YuChar,
  args: [],
};
export const stringType: Type = listType(charType);

export class FunctionRegistrarVisitor implements Visitor<void> {
  constructor(
    private env: Environment,
    private signatureMap: Map<string, TypeScheme>,
    private coreHM: CoreHM,
  ) {}
  visitSequence(node: Sequence): void {
    node.statements.forEach((stmt) => stmt.accept(this));
  }
  visitFunction(node: Function): void {
    const functionName = node.identifier.value;
    let funcScheme = this.signatureMap.get(functionName);
    if (!funcScheme) {
      const funcTypeVar = this.coreHM.freshVar();
      funcScheme = {
        type: "TypeScheme",
        quantifiers: [],
        body: funcTypeVar,
        constraints: new Map(),
      };
      this.env.set(functionName, funcScheme);
    }
    for (const equation of node.equations) {
      if (!equation.body.is(UnguardedBody)) continue;
      const statements = equation.body.sequence.statements;
      statements
        .filter((stmt) => stmt instanceof Function)
        .forEach((func) => {
          this.env.set(func.identifier.value, funcScheme);
        });
    }
  }
  visitTestGroup(node: TestGroup): void {
    node.group.accept(this);
  }
  visitTest(node: Test): void {
    node.body.accept(this);
  }
  visitAssert(node: Assert): void {}
  fallback(node: ASTNode): void {}
}
export class FunctionCheckerVisitor implements Visitor<void> {
  constructor(
    private environments: Environment[],
    private signatureMap: Map<string, TypeScheme>,
    private coreHM: CoreHM,
    private errors: string[],
  ) {}
  visitTestGroup(node: TestGroup): void {
    node.group.accept(this);
  }
  visitTest(node: Test): void {
    node.body.accept(this);
  }
  visitAssert(node: Assert): void {
    const inferenceEngine = new InferenceEngine(
      this.signatureMap,
      this.coreHM,
      this.environments,
    );
    node.body.accept(inferenceEngine);
  }
  visitFunction(node: Function): void {
    const functionName = node.identifier.value;
    let funcScheme = this.signatureMap.get(functionName);
    // Handle function without signature
    if (!funcScheme) {
      const firstEq = node.equations[0];
      if (!firstEq.body.is(UnguardedBody)) return;
      this.environments.unshift(new Map());
      const inferenceEngine = new InferenceEngine(
        this.signatureMap,
        this.coreHM,
        this.environments,
      );
      const paramTypes = firstEq.patterns.map(() => this.coreHM.freshVar());

      paramTypes.forEach((type, i) => {
        try {
          new PatternVisitor(
            this.coreHM,
            this.signatureMap,
            type,
            this.environments,
            inferenceEngine,
          ).visit(firstEq.patterns[i]);
        } catch (error) {
          this.errors.push(
            `Type error in '${functionName}': ${error instanceof Error ? error.message : String(error)}`,
          );
        }
      });

      const equationStatements = firstEq.body.sequence.statements;
      equationStatements.forEach((stmt) =>
        stmt.accept(
          new FunctionCheckerVisitor(
            this.environments,
            this.signatureMap,
            this.coreHM,
            this.errors,
          ),
        ),
      );
      const returnNode = equationStatements.find(
        (stmt) => stmt instanceof Return,
      );
      if (!returnNode) return;

      const returnResult = inferCatching(returnNode, inferenceEngine);
      if (returnResult.success === false) {
        this.errors.push(
          `Type error in '${functionName}': ${returnResult.error}`,
        );
        return;
      }
      const inferredBodyType = returnResult.value;

      const fullFuncType = paramTypes.reduceRight(
        (acc, param) => functionType(param, acc),
        inferredBodyType,
      );

      // Generalize the inferred type to create a polymorphic type scheme
      this.environments.shift();
      funcScheme = this.coreHM.generalize(this.environments[0], fullFuncType);
      this.signatureMap.set(functionName, funcScheme);
      this.environments[0].set(functionName, funcScheme);
    }

    const expectedArity = getArity(this.coreHM.instantiate(funcScheme));
    for (const [index, equation] of node.equations.entries()) {
      if (!equation.body.is(UnguardedBody)) continue;
      if (equation.patterns.length > expectedArity) {
        this.errors.push(
          `Type error in '${functionName}': Too many parameters in equation ${index}. Expected max ${expectedArity}, got ${equation.patterns.length}`,
        );
        continue;
      }
      try {
        const funcType = this.coreHM.instantiate(funcScheme);
        let expectedBodyType = funcType;

        for (let i = 0; i < equation.patterns.length; i++) {
          if (isFunctionType(expectedBodyType)) {
            expectedBodyType = expectedBodyType.args[1];
          }
        }
        const patternTypes = getArgumentTypes(funcType);

        this.environments.unshift(new Map());
        const inferenceEngine = new InferenceEngine(
          this.signatureMap,
          this.coreHM,
          this.environments,
        );
        equation.patterns.forEach((pattern, i) => {
          const argType = patternTypes[i]; // El tipo correspondiente a este patrón
          try {
            pattern.accept(
              new PatternVisitor(
                this.coreHM,
                this.signatureMap,
                argType,
                this.environments,
                inferenceEngine,
              ),
            );
          } catch (error) {
            this.errors.push(
              `Type error in '${functionName}': ${error instanceof Error ? error.message : String(error)}`,
            );
          }
        });

        const equationStatements = equation.body.sequence.statements;
        equationStatements.forEach((stmt) =>
          stmt.accept(
            new FunctionCheckerVisitor(
              this.environments,
              this.signatureMap,
              this.coreHM,
              this.errors,
            ),
          ),
        );
        const returnNode = equationStatements.find(
          (stmt) => stmt instanceof Return,
        );
        if (!returnNode) return;
        const returnResult = returnNode.accept(inferenceEngine);
        if (returnResult.success === false) {
          this.errors.push(
            `Type error in '${functionName}': ${returnResult.error}`,
          );
          return;
        }

        const sub = this.coreHM.unify(returnResult.value, expectedBodyType);
        if (sub.success === false) throw Error(sub.error);
        this.environments.shift();
      } catch (error: any) {
        this.errors.push(`Type error in '${functionName}': ${error.message}`);
      }
    }
  }
  fallback(node: ASTNode): void {}
}

/** The names an `Import` takes: the listed ones, or all its module exports. */
const importedNames = (node: Import): readonly string[] =>
  node.names === undefined ? (HASKELL_MODULES.get(node.module.value) ?? []) : node.names.map((name) => name.value);

/** `prefix.name` has the type of `name`, for every name an `Import` binds. */
const bindImports = (ast: AST, env: Environment): void => {
  for (const node of ast.filter((n): n is Import => n instanceof Import)) {
    const prefix = (node.alias ?? node.module).value;
    for (const name of importedNames(node)) {
      const scheme = env.get(name);
      if (scheme !== undefined) {
        env.set(`${prefix}.${name}`, scheme);
      }
    }
  }
};

export class TypeChecker {
  private signatureMap: Map<string, TypeScheme>;
  private errors: string[];
  private typeAliasMap = new Map<string, Type>();
  private coreHM = new CoreHM(
    this.typeAliasMap,
    new Map([...staticTypeClasses].map(([name, types]) => [name, [...types]])),
  );

  constructor() {
    this.signatureMap = new Map<string, TypeScheme>();
    this.errors = [];
  }
  check(ast: AST): string[] {
    const recordMap = new Map<string, Type>();

    // Phase 1: Collect declarations
    const collector = new DeclarationCollectorVisitor(
      this.errors,
      this.typeAliasMap,
      recordMap,
      this.signatureMap,
      this.coreHM,
    );
    for (const node of ast) {
      try {
        node.accept(collector);
      } catch (error) {
        this.errors.push(
          error instanceof Error ? error.message : String(error),
        );
      }
    }

    this.errors.push(...collector.superclassErrors());
    if (this.errors.length > 0) return this.errors;

    // Phase 2: Infer and check functions
    this.inferencePass(ast);
    this.errors.push(...this.coreHM.resultMethodUses.resolve());

    return this.errors;
  }
  public inferExpression(expr: ASTNode): string {
    if (!this.coreHM || !this.signatureMap)
      throw new Error("Environment not initialized.");

    const globalEnv = new Map<string, TypeScheme>(this.signatureMap);
    const inferenceEngine = new InferenceEngine(
      this.signatureMap,
      this.coreHM,
      [globalEnv],
    );
    const result = expr.accept(inferenceEngine);
    if (result.success === false) throw new Error(result.error);

    return showType(result.value);
  }
  public getKnownSymbols(): string[] {
    return Array.from(this.signatureMap.keys());
  }
  inferencePass(ast: AST): void {
    // Step 1: Register all functions in env
    const globalEnv = new Map<string, TypeScheme>(this.signatureMap);
    const visitor1 = new FunctionRegistrarVisitor(
      globalEnv,
      this.signatureMap,
      this.coreHM,
    );
    for (const node of ast) {
      node.accept(visitor1);
    }
    bindImports(ast, globalEnv);
    // Step 2: Infer and check each function
    const visitor2 = new FunctionCheckerVisitor(
      [globalEnv],
      this.signatureMap,
      this.coreHM,
      this.errors,
    );
    for (const node of ast) {
      node.accept(visitor2);
    }
  }
}

/** The type of `node`, with an error the inference throws (an unmet constraint) as a failed result. */
const inferCatching = (node: ASTNode, engine: InferenceEngine): Result<Type> => {
  try {
    return node.accept(engine);
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : String(error) };
  }
};

type SeenTypeNames = Map<number, string>;

const getVarName = (
  id: number,
  name: string | undefined,
  seen: SeenTypeNames,
): string => {
  if (name) return name;
  if (seen.has(id)) return seen.get(id)!;

  const index = seen.size;
  const letter = String.fromCharCode(97 + (index % 26));
  const suffix = index >= 26 ? Math.floor(index / 26).toString() : "";
  const generatedName = `${letter}${suffix}`;

  seen.set(id, generatedName);
  return generatedName;
};
const collectTypeVars = (t: Type): TypeVar[] =>
  t.type === "TypeVar" ? [t] : t.args.flatMap(collectTypeVars);
const formatBody = (t: Type, seen: SeenTypeNames): string => {
  if (t.type === "TypeVar") return getVarName(t.id, t.name, seen);

  if (isFunctionType(t)) {
    const left = formatBody(t.args[0], seen);
    const right = formatBody(t.args[1], seen);
    return isFunctionType(t.args[0])
      ? `(${left}) -> ${right}`
      : `${left} -> ${right}`;
  }
  if (isListType(t)) {
    if (
      t.args[0].type === "TypeConstructor" &&
      t.args[0].name === YUTYPES.YuChar
    ) {
      return YUTYPES.YuString;
    }
    return `[${showType(t.args[0])}]`;
  }
  if (isTupleType(t))
    return `(${t.args.map((arg) => showType(arg, seen)).join(", ")})`;

  const name = t.name;
  return t.args.length
    ? `${name} ${t.args.map((a) => formatBody(a, seen)).join(" ")}`
    : name;
};

export function showType(t: Type, seen: SeenTypeNames = new Map()): string {
  const bodyStr = formatBody(t, seen);
  const constraints = Array.from(
    new Set(
      collectTypeVars(t).flatMap(({ constraints, id, name }) =>
        constraints.map((c) => `${c} ${getVarName(id, name, seen)}`),
      ),
    ),
  );
  if (constraints.length === 0) return bodyStr;
  const context =
    constraints.length === 1 ? constraints[0] : `(${constraints.join(", ")})`;
  return `${context} => ${bodyStr}`;
}

export function getReturnType(type: Type): Type {
  let t: Type = type;
  while (isFunctionType(t)) t = t.args[1];
  return t;
}
export function getArgumentTypes(type: Type): Type[] {
  const args: Type[] = [];
  let t: Type = type;
  while (isFunctionType(t)) {
    args.push(t.args[0]);
    t = t.args[1];
  }
  return args;
}
export function getArity(type: Type): number {
  return getArgumentTypes(type).length;
}

export function isFunctionType(t: Type): t is FunctionType {
  return (
    t.type === "TypeConstructor" &&
    t.name === YUTYPES.Arrow &&
    t.args.length === 2
  );
}
export function isListType(t: Type): t is ListType {
  return t.name === YUTYPES.List;
}
export function isTupleType(t: Type): t is TupleType {
  return t.name === YUTYPES.Tuple;
}

// If either side is a string primitive or already inferred as stringType,
// we treat the whole operation as string concatenation.
export const isString = (t: Type) =>
  (t.type === "TypeConstructor" && t.name === YUTYPES.YuString) ||
  (t.type === "TypeConstructor" &&
    t.name === YUTYPES.List &&
    t.args[0].type === "TypeConstructor" &&
    t.args[0].name === YUTYPES.YuChar);

export function functionType(params: Type, returnType: Type): FunctionType {
  return {
    type: "TypeConstructor",
    name: YUTYPES.Arrow,
    args: [params, returnType],
  };
}
export function listType(elementsType: Type): ListType {
  return {
    type: "TypeConstructor",
    name: YUTYPES.List,
    args: [elementsType],
  };
}
