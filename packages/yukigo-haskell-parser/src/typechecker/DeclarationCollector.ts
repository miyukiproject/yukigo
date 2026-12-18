import {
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
  SimpleType,
  ListType,
  type Constructor,
} from "yukigo-ast";
import {
  functionType,
  Type,
  TypeConstructor,
  TypeScheme,
  TypeVar,
} from "./checker.js";
import { CoreHM } from "./core.js";
import { TypeBuilder } from "./TypeBuilder.js";
import { typeMappings } from "../utils/types.js";

export class DeclarationCollectorVisitor implements Visitor<void> {
  private builder: TypeBuilder;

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

    const selectors = new Map<string, Type>();
    for (const cons of node.contents) {
      this.declareConstructor(cons, recordType, typeVars, selectors);
    }
    for (const [field, type] of selectors) {
      this.signatureMap.set(field, this.coreHM.generalize(new Map(), type));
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

  visitTypeClass(node: TypeClass) {
    const className = node.name.value;
    if (!this.coreHM.typeClasses.has(className)) {
      this.coreHM.typeClasses.set(className, []);
    }

    // Register method signatures
    for (const sig of node.signatures) {
      this.visitTypeSignature(sig);
    }
  }

  visitInstance(node: Instance) {
    const className = node.className.value;
    let yukigoTypeName = "YuUnknown";

    if (node.type instanceof SimpleType) {
      yukigoTypeName = typeMappings[node.type.value] || node.type.value;
    } else if (node.type instanceof ListType) {
      yukigoTypeName = "YuList";
    }

    let instances = this.coreHM.typeClasses.get(className);
    if (!instances) {
      instances = [];
      this.coreHM.typeClasses.set(className, instances);
    }

    if (!instances.includes(yukigoTypeName)) {
      instances.push(yukigoTypeName);
    }
  }

  visitTypeSignature(node: TypeSignature) {
    const functionName = node.identifier.value;
    if (this.signatureMap.has(functionName)) {
      this.errors.push(
        `Function '${functionName}' has multiple type signatures`,
      );
      return;
    }
    const typeVarMap = new Map<string, TypeVar>();
    const { type, constraints } = this.builder.build(node.body, typeVarMap);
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
