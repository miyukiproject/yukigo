import {
  New,
  StopTraversalException,
  SymbolPrimitive,
  Self,
  ParameterizedType,
  type AST,
  type ASTNode,
  type Attribute,
  type Class,
  type Interface,
  type Method,
  type Object,
  type PrimitiveMethod,
  type Send,
  type SimpleType,
  type TypeSignature,
  type Variable,
} from "yukigo-ast";
import {
  AutoScoped,
  InspectionVisitor,
  ScopedVisitor,
  type VisitorConstructor,
} from "../../utils.js";
@AutoScoped
export class DeclaresAttribute extends ScopedVisitor {
  constructor(
    private readonly attributeName: string,
    scope?: string,
  ) {
    super(scope);
  }
  visitAttribute(node: Attribute): void {
    if (node.identifier.value === this.attributeName) {
      throw new StopTraversalException();
    }
  }
}
@AutoScoped
export class DeclaresClass extends ScopedVisitor {
  constructor(
    private readonly className: string,
    scope?: string,
  ) {
    super(scope);
  }
  visitClass(node: Class): void {
    if (node.identifier.value === this.className) {
      throw new StopTraversalException();
    }
  }
}

export class DeclaresInterface extends InspectionVisitor {
  constructor(private readonly interfaceName: string) {
    super();
  }
  visitInterface(node: Interface): void {
    if (node.identifier.value === this.interfaceName) {
      throw new StopTraversalException();
    }
  }
}
@AutoScoped
export class DeclaresMethod extends ScopedVisitor {
  constructor(
    private readonly methodName: string,
    scope?: string,
  ) {
    super(scope);
  }
  visitMethod(node: Method): void {
    if (node.identifier.value === this.methodName) {
      throw new StopTraversalException();
    }
  }
}

export class DeclaresObject extends InspectionVisitor {
  constructor(private readonly objectName: string) {
    super();
  }
  visitObject(node: Object): void {
    if (node.identifier.value === this.objectName) {
      throw new StopTraversalException();
    }
  }
}
@AutoScoped
export class DeclaresPrimitive extends ScopedVisitor {
  constructor(
    private readonly operatorName: string,
    scope?: string,
  ) {
    super(scope);
  }
  visitPrimitiveMethod(node: PrimitiveMethod): void {
    if (node.operator === this.operatorName) {
      throw new StopTraversalException();
    }
  }
}
@AutoScoped
export class DeclaresSuperclass extends ScopedVisitor {
  constructor(
    private readonly superclassName: string,
    scope?: string,
  ) {
    super(scope);
  }
  visitClass(node: Class): void {
    if (node.extendsSymbol?.value === this.superclassName) {
      throw new StopTraversalException();
    }
  }
}
@AutoScoped
export class Implements extends ScopedVisitor {
  constructor(
    private readonly interfaceName: string,
    scope?: string,
  ) {
    super(scope);
  }
  visitClass(node: Class): void {
    if (
      node.implementsNodes.some(
        (implemented) => implemented.identifier.value === this.interfaceName,
      )
    ) {
      throw new StopTraversalException();
    }
  }
}
@AutoScoped
export class IncludeMixin extends ScopedVisitor {
  constructor(
    private readonly mixinsName: string,
    scope?: string,
  ) {
    super(scope);
  }
  visitClass(node: Class): void {
    if (node.includes.some((sym) => sym.value === this.mixinsName)) {
      throw new StopTraversalException();
    }
  }
}
@AutoScoped
export class Instantiates extends ScopedVisitor {
  constructor(
    private readonly className: string,
    scope?: string,
  ) {
    super(scope);
  }
  visitNew(node: New): void {
    if (node.identifier.value === this.className) {
      throw new StopTraversalException();
    }
  }
}
@AutoScoped
export class UsesDynamicPolymorphism extends ScopedVisitor {
  private count = 0;

  constructor(
    private readonly selectorName: string,
    scope?: string,
  ) {
    super(scope);
  }

  visitMethod(node: Method): void {
    if (node.identifier.value === this.selectorName) {
      this.count++;
      if (this.count >= 2) {
        throw new StopTraversalException();
      }
    }
  }
}
@AutoScoped
export class UsesInheritance extends ScopedVisitor {
  visitClass(node: Class): void {
    if (node.extendsSymbol != null) {
      throw new StopTraversalException();
    }
  }
  visitInterface(node: Interface): void {
    if (node.extendsSymbol.length > 0) {
      throw new StopTraversalException();
    }
  }
}
@AutoScoped
export class UsesMixins extends ScopedVisitor {
  visitClass(node: Class): void {
    if (node.includes.length > 0) {
      throw new StopTraversalException();
    }
  }
}
@AutoScoped
export class UsesObjectComposition extends ScopedVisitor {
  visitAttribute(node: Attribute): void {
    if (node.expression.is(New)) {
      throw new StopTraversalException();
    }
  }
}

/** The type signatures under a node, at any depth. */
class SignatureCollector extends InspectionVisitor {
  public readonly signatures: TypeSignature[] = [];
  visitTypeSignature(node: TypeSignature): void {
    this.signatures.push(node);
  }
}

const signaturesUnder = (node: ASTNode): TypeSignature[] => {
  const collector = new SignatureCollector();
  node.accept(collector);
  return collector.signatures;
};

/** A computation's signature (`name :: inputs -> output`), not a variable's. */
const isSubroutineSignature = (node: TypeSignature): boolean =>
  node.body instanceof ParameterizedType;

/**
 * A class that declares two different signatures of one name: Mulang's
 * usesStaticMethodOverload. Methods without signatures overload nothing.
 */
export class UsesStaticMethodOverload extends ScopedVisitor {
  visitClass(node: Class): void {
    const signatures = signaturesUnder(node.expression).filter(
      isSubroutineSignature,
    );
    const overloads = signatures.some((s1) =>
      signatures.some(
        (s2) =>
          s1 !== s2 &&
          s1.identifier.value === s2.identifier.value &&
          s1.body.toString() !== s2.body.toString(),
      ),
    );
    if (overloads) {
      throw new StopTraversalException();
    }
    super.visitClass(node);
  }
}

/** The type names a type mentions, at any depth. */
class TypeNames extends InspectionVisitor {
  public readonly names = new Set<string>();
  visitSimpleType(node: SimpleType): void {
    this.names.add(node.value);
    super.visitSimpleType(node);
  }
}

const typeNames = (type: ASTNode): Set<string> => {
  const collector = new TypeNames();
  type.accept(collector);
  return collector.names;
};

/** The program's interfaces that declare a computation, and how many classes implement each. */
class InterfaceCensus extends InspectionVisitor {
  public readonly withComputations = new Set<string>();
  public readonly implementors = new Map<string, number>();
  visitInterface(node: Interface): void {
    if (signaturesUnder(node.expression).some(isSubroutineSignature)) {
      this.withComputations.add(node.identifier.value);
    }
    super.visitInterface(node);
  }
  visitClass(node: Class): void {
    for (const implemented of node.implementsNodes) {
      const name = implemented.identifier.value;
      this.implementors.set(name, (this.implementors.get(name) ?? 0) + 1);
    }
    super.visitClass(node);
  }
}

/**
 * Code typed with an interface that declares a computation and that more than
 * one class implements. The interface and its implementors may be anywhere in the program, so it needs the whole of it.
 */
export class UsesStaticPolymorphism extends ScopedVisitor {
  private polymorphic = new Set<string>();

  setContext(program: AST): void {
    const census = new InterfaceCensus();
    program.forEach((node) => node.accept(census));
    this.polymorphic = new Set(
      [...census.withComputations].filter(
        (name) => (census.implementors.get(name) ?? 0) > 1,
      ),
    );
  }

  private check(type: ASTNode | undefined): void {
    if (
      type !== undefined &&
      [...typeNames(type)].some((name) => this.polymorphic.has(name))
    ) {
      throw new StopTraversalException();
    }
  }

  visitTypeSignature(node: TypeSignature): void {
    this.check(node.body);
  }

  visitVariable(node: Variable): void {
    this.check(node.variableType);
    super.visitVariable(node);
  }
}
@AutoScoped
export class UsesDynamicMethodOverload extends ScopedVisitor {
  constructor(scope?: string) {
    super(scope);
  }

  visitMethod(node: Method): void {
    if (node.equations.length > 1) throw new StopTraversalException();
  }
}
@AutoScoped
class AbstractMethodCollector extends ScopedVisitor {
  public abstractMethods: Set<string> = new Set();
  constructor(scope?: string) {
    super(scope);
  }
  visitMethod(node: Method): void {
    if (node.isAbstract) this.abstractMethods.add(node.identifier.value);
  }
  // stop propagation to not mix scopes
  visitClass(node: Class) {
    return;
  }
  visitObject(node: Object) {
    return;
  }
}
@AutoScoped
export class UsesTemplateMethod extends ScopedVisitor {
  private abstractMethodsStack: Set<string>[] = [];
  constructor(scope?: string) {
    super(scope);
  }
  visitClass(node: Class): void {
    const collector = new AbstractMethodCollector(this.binding);
    if (node.expression) node.expression.accept(collector);
    this.abstractMethodsStack.push(collector.abstractMethods);
    node.expression.accept(this);
    this.abstractMethodsStack.pop();
  }

  visitSend(node: Send): void {
    if (!node.receiver.is(Self)) return;
    if (this.abstractMethodsStack.length === 0) return;
    const currentAbstractMethods = this.abstractMethodsStack[0];

    // This doesnt match if message is complex expression
    if (!node.selector.is(SymbolPrimitive)) return;
    const selectorName = node.selector.value;

    const isMessageAbstract = currentAbstractMethods.has(selectorName);

    if (isMessageAbstract) throw new StopTraversalException();
  }
}

export const objectInspections: Record<string, VisitorConstructor> = {
  DeclaresAttribute: DeclaresAttribute,
  DeclaresClass: DeclaresClass,
  DeclaresInterface: DeclaresInterface,
  DeclaresMethod: DeclaresMethod,
  DeclaresObject: DeclaresObject,
  DeclaresPrimitive: DeclaresPrimitive,
  DeclaresSuperclass: DeclaresSuperclass,
  Implements: Implements,
  IncludeMixin: IncludeMixin,
  Instantiates: Instantiates,
  UsesDynamicPolymorphism: UsesDynamicPolymorphism,
  UsesInheritance: UsesInheritance,
  UsesMixins: UsesMixins,
  UsesObjectComposition: UsesObjectComposition,
  UsesStaticMethodOverload: UsesStaticMethodOverload,
  UsesDynamicMethodOverload: UsesDynamicMethodOverload,
  UsesTemplateMethod: UsesTemplateMethod,
  UsesStaticPolymorphism,
};
