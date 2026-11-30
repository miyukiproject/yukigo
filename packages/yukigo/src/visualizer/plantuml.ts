import {
  ASTNode,
  Attribute,
  Class,
  Interface,
  Method,
  New,
  Object as YuObject,
  Sequence,
  SymbolPrimitive,
  NumberPrimitive,
  StringPrimitive,
  BooleanPrimitive,
  NilPrimitive,
  VariablePattern,
  ListPrimitive,
} from "yukigo-ast";

export interface PlantUMLOptions {
  /** Title of the diagram */
  title?: string;
  /** Layout direction: 'TB' (top to bottom) or 'LR' (left to right) */
  direction?: "TB" | "LR";
  /** Show attributes/fields in classes and objects (default: true) */
  showFields?: boolean;
  /** Show methods in classes and objects (default: true) */
  showMethods?: boolean;
  /** Infer association arrows between classes when attributes instantiate or reference other classes (default: true) */
  showAssociations?: boolean;
  /** Infer dependency arrows when methods instantiate other classes (default: false) */
  showDependencies?: boolean;
  /** Filter out standard library classes like Object, Collection, List, Set, Exception, etc. (default: true) */
  filterPrelude?: boolean;
  /** Additional class or object names to exclude */
  exclude?: string[];
  /** Include initial attribute values in classes (default: false; objects always show values if present) */
  showAttributeValuesInClasses?: boolean;
  /** How singletons/objects should be rendered: 'object' (PlantUML object) or 'class' (class <<singleton>>) */
  singletonStyle?: "object" | "class";
  /** Custom skinparam settings */
  skinparam?: Record<string, string>;
}

export const DEFAULT_PRELUDE_CLASSES = new Set([
  "Object",
  "Number",
  "String",
  "Boolean",
  "Collection",
  "List",
  "Set",
  "Dictionary",
  "Pair",
  "Range",
  "Closure",
  "Date",
  "Exception",
  "StackOverflowException",
  "ElementNotFoundException",
  "DomainException",
  "EvaluationError",
  "MessageNotUnderstoodException",
  "StackTraceElement",
  "OtherValueExpectedException",
  "AssertionException",
  "StringPrinter",
  // Wollok runtime and prelude singletons
  "void",
  "collection",
  "calendar",
  "io",
  "console",
  "assert",
  "game",
  "keyboard",
  "sound",
  "mirror",
]);

interface FieldInfo {
  name: string;
  initialValue?: string;
  targetType?: string;
  isCollection?: boolean;
}

interface MethodInfo {
  name: string;
  parameters: string[];
  isAbstract: boolean;
  createdClasses: string[];
}

interface ClassInfo {
  name: string;
  isAbstract: boolean;
  superclass?: string;
  mixins: string[];
  fields: FieldInfo[];
  methods: MethodInfo[];
}

interface ObjectInfo {
  name: string;
  superclass?: string;
  fields: FieldInfo[];
  methods: MethodInfo[];
}

interface InterfaceInfo {
  name: string;
  superinterfaces: string[];
  methods: MethodInfo[];
}

/**
 * Extracts string representation of literal primitive values.
 */
function formatInitialValue(expr: any): string | undefined {
  if (!expr) return undefined;
  if (expr.is?.(NumberPrimitive) || expr.constructor?.name === "NumberPrimitive") {
    return String(expr.value);
  }
  if (expr.is?.(StringPrimitive) || expr.constructor?.name === "StringPrimitive") {
    return `"${expr.value}"`;
  }
  if (expr.is?.(BooleanPrimitive) || expr.constructor?.name === "BooleanPrimitive") {
    return String(expr.value);
  }
  if (expr.is?.(NilPrimitive) || expr.constructor?.name === "NilPrimitive") {
    return "null";
  }
  if (expr.is?.(SymbolPrimitive) || expr.constructor?.name === "SymbolPrimitive") {
    return expr.value;
  }
  if (expr.is?.(ListPrimitive) || expr.constructor?.name === "ListPrimitive") {
    return "[]";
  }
  if (expr.is?.(New) || expr.constructor?.name === "New") {
    return `new ${expr.identifier?.value || "Object"}()`;
  }
  return undefined;
}

/**
 * Inspects an attribute expression to find instantiated class for associations.
 */
function inspectAttributeTarget(expr: any): { targetType?: string; isCollection?: boolean } {
  if (!expr) return {};
  if (expr.is?.(New) || expr.constructor?.name === "New") {
    return { targetType: expr.identifier?.value, isCollection: false };
  }
  if (expr.is?.(ListPrimitive) || expr.constructor?.name === "ListPrimitive") {
    const elements = (expr.value || []) as any[];
    for (const elem of elements) {
      if (elem.is?.(New) || elem.constructor?.name === "New") {
        return { targetType: elem.identifier?.value, isCollection: true };
      }
    }
    return { isCollection: true };
  }
  return {};
}

/**
 * Collects any 'New' expressions inside a method body for dependency tracking.
 */
function collectInstantiations(node: any, results: Set<string>): void {
  if (!node || typeof node !== "object") return;
  if (node.is?.(New) || node.constructor?.name === "New") {
    if (node.identifier?.value) results.add(node.identifier.value);
  }
  // Recursively inspect array or object properties
  for (const key of Object.keys(node)) {
    const val = node[key];
    if (Array.isArray(val)) {
      for (const item of val) collectInstantiations(item, results);
    } else if (val && typeof val === "object" && key !== "loc" && key !== "metadata") {
      collectInstantiations(val, results);
    }
  }
}

/**
 * Extracts structured class info from a Yukigo Class node.
 */
function extractClassInfo(node: Class): ClassInfo {
  const name = node.identifier.value;
  const superclass = node.extendsSymbol?.value;
  const mixins = (node.includes || []).map((s) => s.value);
  const fields: FieldInfo[] = [];
  const methods: MethodInfo[] = [];

  const statements: ASTNode[] =
    node.expression && (node.expression.is?.(Sequence) || node.expression.constructor?.name === "Sequence")
      ? (node.expression as Sequence).statements
      : [];

  for (const stmt of statements) {
    if (stmt.is?.(Attribute) || stmt.constructor?.name === "Attribute") {
      const attr = stmt as Attribute;
      const initialValue = formatInitialValue(attr.expression);
      const target = inspectAttributeTarget(attr.expression);
      fields.push({
        name: attr.identifier.value,
        initialValue,
        targetType: target.targetType,
        isCollection: target.isCollection,
      });
    } else if (stmt.is?.(Method) || stmt.constructor?.name === "Method") {
      const met = stmt as Method;
      const eq = met.equations?.[0];
      const parameters = (eq?.patterns || []).map((pat) => {
        if (pat.is?.(VariablePattern) || pat.constructor?.name === "VariablePattern") {
          return (pat as VariablePattern).name.value;
        }
        return "arg";
      });

      const bodySeq = (eq?.body as any)?.sequence?.statements || [];
      const isAbstract = met.isAbstract || (bodySeq.length === 0 && !eq?.returnExpr);

      const createdClasses = new Set<string>();
      collectInstantiations(eq?.body, createdClasses);

      methods.push({
        name: met.identifier.value,
        parameters,
        isAbstract,
        createdClasses: [...createdClasses],
      });
    }
  }

  const isAbstract = methods.some((m) => m.isAbstract);

  return { name, isAbstract, superclass, mixins, fields, methods };
}

/**
 * Extracts structured object info from a Yukigo Object node.
 */
function extractObjectInfo(node: YuObject): ObjectInfo {
  const name = node.identifier.value;
  const superclass =
    node.extendsSymbol && node.extendsSymbol.value !== "Object"
      ? node.extendsSymbol.value
      : undefined;

  const fields: FieldInfo[] = [];
  const methods: MethodInfo[] = [];

  const statements: ASTNode[] =
    node.expression && (node.expression.is?.(Sequence) || node.expression.constructor?.name === "Sequence")
      ? (node.expression as Sequence).statements
      : [];

  for (const stmt of statements) {
    if (stmt.is?.(Attribute) || stmt.constructor?.name === "Attribute") {
      const attr = stmt as Attribute;
      const initialValue = formatInitialValue(attr.expression);
      const target = inspectAttributeTarget(attr.expression);
      fields.push({
        name: attr.identifier.value,
        initialValue,
        targetType: target.targetType,
        isCollection: target.isCollection,
      });
    } else if (stmt.is?.(Method) || stmt.constructor?.name === "Method") {
      const met = stmt as Method;
      const eq = met.equations?.[0];
      const parameters = (eq?.patterns || []).map((pat) => {
        if (pat.is?.(VariablePattern) || pat.constructor?.name === "VariablePattern") {
          return (pat as VariablePattern).name.value;
        }
        return "arg";
      });

      const bodySeq = (eq?.body as any)?.sequence?.statements || [];
      const isAbstract = met.isAbstract || (bodySeq.length === 0 && !eq?.returnExpr);

      const createdClasses = new Set<string>();
      collectInstantiations(eq?.body, createdClasses);

      methods.push({
        name: met.identifier.value,
        parameters,
        isAbstract,
        createdClasses: [...createdClasses],
      });
    }
  }

  return { name, superclass, fields, methods };
}

/**
 * Extracts structured interface info from a Yukigo Interface node.
 */
function extractInterfaceInfo(node: Interface): InterfaceInfo {
  const name = node.identifier.value;
  const superinterfaces = (node.extendsSymbol || []).map((s) => s.value);
  const methods: MethodInfo[] = [];

  const statements: ASTNode[] =
    node.expression && (node.expression.is?.(Sequence) || node.expression.constructor?.name === "Sequence")
      ? (node.expression as Sequence).statements
      : [];

  for (const stmt of statements) {
    if (stmt.is?.(Method) || stmt.constructor?.name === "Method") {
      const met = stmt as Method;
      const eq = met.equations?.[0];
      const parameters = (eq?.patterns || []).map((pat) => {
        if (pat.is?.(VariablePattern) || pat.constructor?.name === "VariablePattern") {
          return (pat as VariablePattern).name.value;
        }
        return "arg";
      });
      methods.push({
        name: met.identifier.value,
        parameters,
        isAbstract: true,
        createdClasses: [],
      });
    }
  }

  return { name, superinterfaces, methods };
}

/**
 * Converts a Yukigo AST (array of AST nodes) into PlantUML class/object diagram syntax.
 *
 * @param ast The array of Yukigo AST nodes.
 * @param options Configuration options for rendering the PlantUML diagram.
 * @returns A string containing the complete PlantUML diagram source code.
 */
export function astToPlantUML(ast: ASTNode[], options: PlantUMLOptions = {}): string {
  const {
    title,
    direction = "TB",
    showFields = true,
    showMethods = true,
    showAssociations = true,
    showDependencies = false,
    filterPrelude = true,
    exclude = [],
    showAttributeValuesInClasses = false,
    singletonStyle = "object",
    skinparam = {},
  } = options;

  const excludedSet = new Set(exclude);
  if (filterPrelude) {
    DEFAULT_PRELUDE_CLASSES.forEach((c) => excludedSet.add(c));
  }

  const classes: ClassInfo[] = [];
  const objects: ObjectInfo[] = [];
  const interfaces: InterfaceInfo[] = [];

  for (const node of ast) {
    if (!node || typeof node !== "object") continue;
    const kind = node.constructor?.name;

    if (kind === "Class" || node.is?.(Class)) {
      const info = extractClassInfo(node as Class);
      if (!excludedSet.has(info.name)) classes.push(info);
    } else if (kind === "Object" || node.is?.(YuObject)) {
      const info = extractObjectInfo(node as YuObject);
      if (!excludedSet.has(info.name)) objects.push(info);
    } else if (kind === "Interface" || node.is?.(Interface)) {
      const info = extractInterfaceInfo(node as Interface);
      if (!excludedSet.has(info.name)) interfaces.push(info);
    }
  }

  const knownTypes = new Set<string>([
    ...classes.map((c) => c.name),
    ...objects.map((o) => o.name),
    ...interfaces.map((i) => i.name),
  ]);

  const lines: string[] = [];
  lines.push("@startuml");

  if (title) {
    lines.push(`title ${title}`);
  }

  lines.push(`top to bottom direction`);
  if (direction === "LR") {
    lines[lines.length - 1] = "left to right direction";
  }

  // Clean default skinparams
  lines.push("skinparam classAttributeIconSize 0");
  lines.push("skinparam monochrome false");
  lines.push("skinparam shadowing false");
  lines.push("skinparam packageStyle rectangle");

  for (const [key, value] of Object.entries(skinparam)) {
    lines.push(`skinparam ${key} ${value}`);
  }

  lines.push("");

  // 1. Render Interfaces
  if (interfaces.length > 0) {
    lines.push("' --- Interfaces ---");
    for (const iface of interfaces) {
      lines.push(`interface ${iface.name} {`);
      if (showMethods) {
        for (const met of iface.methods) {
          lines.push(`  + ${met.name}(${met.parameters.join(", ")})`);
        }
      }
      lines.push("}");
      lines.push("");
    }
  }

  // 2. Render Classes
  if (classes.length > 0) {
    lines.push("' --- Classes ---");
    for (const cls of classes) {
      const classKeyword = cls.isAbstract ? "abstract class" : "class";
      lines.push(`${classKeyword} ${cls.name} {`);

      // Attributes
      if (showFields && cls.fields.length > 0) {
        for (const field of cls.fields) {
          // If association is shown and target is known, we can skip displaying it as text field to avoid redundancy
          if (showAssociations && field.targetType && knownTypes.has(field.targetType)) {
            continue;
          }
          if (showAttributeValuesInClasses && field.initialValue) {
            lines.push(`  - ${field.name} = ${field.initialValue}`);
          } else {
            lines.push(`  - ${field.name}`);
          }
        }
      }

      // Separator if both fields and methods exist
      if (showFields && showMethods && cls.fields.length > 0 && cls.methods.length > 0) {
        lines.push("  --");
      }

      // Methods
      if (showMethods && cls.methods.length > 0) {
        for (const met of cls.methods) {
          const prefix = met.isAbstract ? "{abstract} +" : "+";
          lines.push(`  ${prefix} ${met.name}(${met.parameters.join(", ")})`);
        }
      }

      lines.push("}");
      lines.push("");
    }
  }

  // 3. Render Objects (Singletons / WKOs)
  if (objects.length > 0) {
    lines.push("' --- Objects (Singletons) ---");
    for (const obj of objects) {
      if (singletonStyle === "class") {
        const stereotype = obj.superclass ? `<< (O,#FFAA00) ${obj.superclass} >>` : `<< (O,#FFAA00) singleton >>`;
        lines.push(`class "${obj.name}" as ${obj.name} ${stereotype} {`);
      } else {
        const stereotype = obj.superclass ? ` <<${obj.superclass}>>` : "";
        lines.push(`object ${obj.name}${stereotype} {`);
      }

      if (showFields && obj.fields.length > 0) {
        for (const field of obj.fields) {
          if (showAssociations && field.targetType && knownTypes.has(field.targetType)) {
            continue;
          }
          if (field.initialValue) {
            lines.push(`  ${field.name} = ${field.initialValue}`);
          } else {
            lines.push(`  ${field.name}`);
          }
        }
      }

      if (showMethods && obj.methods.length > 0) {
        if (showFields && obj.fields.length > 0) lines.push("  --");
        for (const met of obj.methods) {
          lines.push(`  + ${met.name}(${met.parameters.join(", ")})`);
        }
      }

      lines.push("}");
      lines.push("");
    }
  }

  // 4. Relationships: Inheritance & Mixins
  lines.push("' --- Relationships ---");
  const relationships: string[] = [];

  for (const cls of classes) {
    // Inheritance
    if (cls.superclass && knownTypes.has(cls.superclass)) {
      relationships.push(`${cls.superclass} <|-- ${cls.name}`);
    } else if (cls.superclass && !excludedSet.has(cls.superclass)) {
      relationships.push(`${cls.superclass} <|-- ${cls.name}`);
    }

    // Mixins
    for (const mixin of cls.mixins) {
      relationships.push(`${mixin} <|.. ${cls.name} : <<mixed with>>`);
    }

    // Associations from fields
    if (showAssociations) {
      for (const field of cls.fields) {
        if (field.targetType && knownTypes.has(field.targetType)) {
          const arrow = field.isCollection ? `--> "*"` : `--> "1"`;
          relationships.push(`${cls.name} ${arrow} ${field.targetType} : ${field.name}`);
        }
      }
    }

    // Dependencies from methods
    if (showDependencies) {
      for (const met of cls.methods) {
        for (const target of met.createdClasses) {
          if (knownTypes.has(target) && target !== cls.name) {
            relationships.push(`${cls.name} ..> ${target} : <<creates>>`);
          }
        }
      }
    }
  }

  for (const obj of objects) {
    // Inheritance for objects
    if (obj.superclass && knownTypes.has(obj.superclass)) {
      relationships.push(`${obj.superclass} <|-- ${obj.name}`);
    }

    // Associations from fields
    if (showAssociations) {
      for (const field of obj.fields) {
        if (field.targetType && knownTypes.has(field.targetType)) {
          const arrow = field.isCollection ? `--> "*"` : `--> "1"`;
          relationships.push(`${obj.name} ${arrow} ${field.targetType} : ${field.name}`);
        }
      }
    }
  }

  for (const iface of interfaces) {
    for (const superiface of iface.superinterfaces) {
      relationships.push(`${superiface} <|-- ${iface.name}`);
    }
  }

  // Deduplicate and output relationships
  const uniqueRel = Array.from(new Set(relationships));
  for (const rel of uniqueRel) {
    lines.push(rel);
  }

  lines.push("");
  lines.push("@enduml");

  return lines.join("\n");
}
