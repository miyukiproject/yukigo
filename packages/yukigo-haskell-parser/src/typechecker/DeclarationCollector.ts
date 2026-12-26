import type {
  ASTNode,
  Record,
  TypeAlias,
  TypeSignature,
  Visitor,
  TestGroup,
  Test,
  Assert,
  TypeClass,
  Instance,
  Constructor,
} from "yukigo-ast";
import {
  functionType,
  type Type,
  type TypeConstructor,
  type TypeScheme,
  type TypeVar,
} from "./checker.js";
import type { CoreHM } from "./core.js";
import { TypeBuilder } from "./TypeBuilder.js";
import { addInstance, instanceTypeName, missingSuperclassInstances } from "./classes.js";
import { dispatchPosition } from "../classInfo.js";

/** A class method's signature constrains the class variable to the class: `area :: Shape a => a -> Int`. */
const constrainClassVariable = (
  constraints: Map<number, string[]>,
  typeVarMap: Map<string, TypeVar>,
  { variable, className }: { variable: string; className: string },
): void => {
  const classVariable = typeVarMap.get(variable);
  if (classVariable !== undefined) {
    constraints.set(classVariable.id, [...(constraints.get(classVariable.id) ?? []), className]);
  }
};

export class DeclarationCollectorVisitor implements Visitor<void> {
  private builder: TypeBuilder;
  /** Each class's superclasses, by name. */
  private readonly superclasses = new Map<string, string[]>();

  constructor(
    private errors: string[],
    private typeAliasMap: Map<string, Type>,
    private recordMap: Map<string, Type>,
    private signatureMap: Map<string, TypeScheme>,
    private coreHM: CoreHM,
  ) {
    this.builder = new TypeBuilder(this.coreHM);
  }

  visitTypeAlias(node: TypeAlias) {
    const typeAliasIdentifier = node.identifier.value;
    if (
      this.typeAliasMap.has(typeAliasIdentifier) ||
      this.recordMap.has(typeAliasIdentifier)
    ) {
      this.errors.push(`Multiple declaration of '${typeAliasIdentifier}'.`);
      return;
    }

    const { type } = this.builder.build(node.value);
    this.typeAliasMap.set(typeAliasIdentifier, type);
  }
  visitRecord(node: Record) {
    const recordIdentifier = node.name.value;
    if (
      this.typeAliasMap.has(recordIdentifier) ||
      this.recordMap.has(recordIdentifier)
    ) {
      this.errors.push(`Multiple declaration of '${recordIdentifier}'.`);
      return;
    }

    // The type itself, applied to its parameters
    const typeVars = new Map<string, TypeVar>(
      node.parameters.map((p) => [p.value, { ...this.coreHM.freshVar(), name: p.value }]),
    );
    const recordType: TypeConstructor = {
      type: "TypeConstructor",
      name: recordIdentifier,
      args: [...typeVars.values()],
    };
    this.recordMap.set(recordIdentifier, recordType);
    this.addDerivedInstances(node);

    const selectors = new Map<string, Type>();
    for (const cons of node.contents) {
      this.declareConstructor(cons, recordType, typeVars, selectors);
    }
    for (const [field, type] of selectors) {
      this.signatureMap.set(field, this.coreHM.generalize(new Map(), type));
    }
  }

  /** `deriving (Eq, Show)` makes the type an instance of each class. */
  private addDerivedInstances(node: Record): void {
    for (const derived of node.deriving ?? []) {
      addInstance(this.coreHM.typeClasses, derived.value, node.name.value);
    }
  }

  /**
   * A constructor is a function from its fields to the type; each named
   * field, added to `selectors`, a function from the type to the field.
   */
  private declareConstructor(
    cons: Constructor,
    recordType: TypeConstructor,
    typeVars: Map<string, TypeVar>,
    selectors: Map<string, Type>,
  ): void {
    if (this.signatureMap.has(cons.name.value)) {
      this.errors.push(`Constructor '${cons.name.value}' is already defined`);
      return;
    }
    const paramTypes = cons.fields.map((field) => this.builder.build(field.value, typeVars).type);
    const funcType = paramTypes.reduceRight<Type>((acc, param) => functionType(param, acc), recordType);
    this.signatureMap.set(cons.name.value, this.coreHM.generalize(new Map(), funcType));
    cons.fields.forEach((field, i) => {
      if (field.name !== undefined) {
        selectors.set(field.name.value, functionType(recordType, paramTypes[i]));
      }
    });
  }

  /** Its superclasses; each method's signature constrains the class variable to the class. */
  visitTypeClass(node: TypeClass) {
    const className = node.name.value;
    if (!this.coreHM.typeClasses.has(className)) {
      this.coreHM.typeClasses.set(className, []);
    }
    this.superclasses.set(className, node.superclasses.map((constraint) => constraint.name));
    for (const sig of node.signatures) {
      this.visitTypeSignature(sig, { variable: node.variable.value, className });
      if (dispatchPosition(sig.body, node.variable.value) === undefined) {
        this.coreHM.resultMethods.set(sig.identifier.value, className);
      }
    }
  }

  visitInstance(node: Instance) {
    addInstance(this.coreHM.typeClasses, node.className.value, instanceTypeName(node.type));
  }

  /** Errors for the instances whose type lacks an instance of the class's superclasses. */
  public superclassErrors(): string[] {
    return missingSuperclassInstances(this.coreHM.typeClasses, this.superclasses);
  }

  visitTypeSignature(node: TypeSignature, classMethod?: { variable: string; className: string }) {
    const functionName = node.identifier.value;
    if (this.signatureMap.has(functionName)) {
      this.errors.push(
        `Function '${functionName}' has multiple type signatures`,
      );
      return;
    }
    const typeVarMap = new Map<string, TypeVar>();
    const { type, constraints } = this.builder.build(node.body, typeVarMap);
    if (classMethod !== undefined) {
      constrainClassVariable(constraints, typeVarMap, classMethod);
    }
    const quantifiers = Array.from(typeVarMap.values()).map((tv) => tv.id);
    this.signatureMap.set(functionName, {
      type: "TypeScheme",
      quantifiers,
      body: type,
      constraints,
    });
  }
  visitTestGroup(node: TestGroup): void {
    node.group.accept(this);
  }
  visitTest(node: Test): void {
    node.body.accept(this);
  }
  visitAssert(node: Assert): void {
    // assertions don't contain declarations
  }
  visit(node: ASTNode): void {
    node.accept(this);
  }
  fallback(node: ASTNode): void {}
}
