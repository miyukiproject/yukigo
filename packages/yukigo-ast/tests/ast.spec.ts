import { expect } from "chai";
import {
  ASTNode,
  Attribute,
  FieldAccess,
  Self,
  DefaultPattern,
  RestPattern,
  Break,
  Case,
  Continue,
  For,
  Repeat,
  Switch,
  While,
  Class,
  ObjectConstructor,
  Equation,
  ForLoop,
  Method,
  NumberPrimitive,
  Sequence,
  SourceLocation,
  StringPrimitive,
  SymbolPrimitive,
  TraverseVisitor,
  UnguardedBody,
  VariablePattern,
} from "../dist";
import { it } from "mocha";

describe("AST", () => {

  it("funcion is da true si concide el constructor", () => {
    const nodoPrueba = new NumberPrimitive(1);
    expect(nodoPrueba.is(NumberPrimitive)).to.be.true;
  });

  it("funcion is da false si no conincide el constructor", () => {
    const nodoPrueba = new NumberPrimitive(1);
    expect(nodoPrueba.is(StringPrimitive)).to.be.false;
  });

  it("construye un ForLoop a partir de un objeto de opciones", () => {
    const initialization = new NumberPrimitive(0);
    const condition = new NumberPrimitive(10);
    const update = new NumberPrimitive(1);
    const body = new NumberPrimitive(2);
    const loc = new SourceLocation(4, 8);

    const node = new ForLoop(
      { initialization, condition, update, body },
      loc,
    );

    expect(node.initialization).to.equal(initialization);
    expect(node.condition).to.equal(condition);
    expect(node.update).to.equal(update);
    expect(node.body).to.equal(body);
    expect(node.loc).to.equal(loc);
    expect(node.toJSON()).to.deep.equal({
      type: "ForLoop",
      initialization: initialization.toJSON(),
      condition: condition.toJSON(),
      update: update.toJSON(),
      body: body.toJSON(),
    });
  });

  it("construye un Class con includes vacio por defecto", () => {
    const identifier = new SymbolPrimitive("Bird");
    const expression = new Sequence([]);

    const node = new Class({ identifier, expression });

    expect(node.identifier).to.equal(identifier);
    expect(node.expression).to.equal(expression);
    expect(node.extendsSymbol).to.be.undefined;
    expect(node.implementsNodes).to.deep.equal([]);
    expect(node.includes).to.deep.equal([]);
  });

  describe("ObjectConstructor", () => {
    const body = new UnguardedBody(new Sequence([new NumberPrimitive(1)]));
    const equation = new Equation([new VariablePattern(new SymbolPrimitive("x"))], body);

    it("serializes its equations and, when given, its name", () => {
      const named = new ObjectConstructor([equation], new SymbolPrimitive("initialize"));
      expect(named.toJSON()).to.include({ type: "ObjectConstructor" });
      expect(named.toJSON()).to.have.property("identifier");
      expect(new ObjectConstructor([equation]).toJSON()).to.not.have.property("identifier");
    });

    it("is traversed into its name and equations", () => {
      const seen: string[] = [];
      class Collector extends TraverseVisitor {
        visitSymbolPrimitive(node: SymbolPrimitive): void {
          seen.push(node.value);
        }
        visitNumberPrimitive(node: NumberPrimitive): void {
          seen.push(String(node.value));
        }
      }
      new ObjectConstructor([equation], new SymbolPrimitive("initialize")).accept(new Collector());
      expect(seen).to.include.members(["initialize", "x", "1"]);
    });
  });
  describe("Method", () => {
    const equation = new Equation([], new UnguardedBody(new Sequence([])));

    it("is an instance method unless marked static", () => {
      const method = new Method(new SymbolPrimitive("m"), [equation]);
      expect(method.isStatic).to.equal(false);
      expect(method.toJSON()).to.not.have.property("isStatic");
    });

    it("serializes isStatic when it belongs to the class", () => {
      const method = new Method(new SymbolPrimitive("m"), [equation], undefined, false, true);
      expect(method.isStatic).to.equal(true);
      expect(method.toJSON()).to.include({ isStatic: true });
    });
  });
  describe("Loop labels and switch fallthrough", () => {
    const body = new Sequence([]);
    const one = new NumberPrimitive(1);
    const outer = new SymbolPrimitive("outer");

    it("leaves out unset labels and fallthrough", () => {
      for (const node of [
        new While(one, body),
        new Repeat(one, body),
        new For(body, []),
        new ForLoop({ initialization: body, condition: one, update: body, body }),
        new Break(),
        new Continue(),
        new Switch(one, [new Case(one, body)]),
      ]) {
        expect(node.toJSON()).to.not.have.property("label");
        expect(node.toJSON()).to.not.have.property("fallthrough");
      }
    });

    it("serializes a label on loops, switch, break and continue", () => {
      for (const node of [
        new While(one, body, undefined, outer),
        new Repeat(one, body, undefined, outer),
        new For(body, [], undefined, outer),
        new ForLoop({ initialization: body, condition: one, update: body, body, label: outer }),
        new Break(undefined, undefined, outer),
        new Continue(undefined, undefined, outer),
        new Switch(one, [], undefined, undefined, false, outer),
      ]) {
        expect(node.toJSON()).to.deep.include({ label: outer.toJSON() });
      }
    });

    it("serializes a switch that falls through", () => {
      const node = new Switch(one, [new Case(one, body)], undefined, undefined, true);
      expect(node.fallthrough).to.equal(true);
      expect(node.toJSON()).to.include({ fallthrough: true });
    });
  });
  describe("Sequence", () => {
    it("opens no scope unless marked", () => {
      const block = new Sequence([]);
      expect(block.opensScope).to.equal(false);
      expect(block.toJSON()).to.not.have.property("opensScope");
    });

    it("serializes a block that opens a scope", () => {
      const block = new Sequence([], undefined, true);
      expect(block.toJSON()).to.include({ opensScope: true });
    });
  });
  describe("Parameters", () => {
    it("serializes a rest parameter", () => {
      expect(new RestPattern(new SymbolPrimitive("xs")).toJSON()).to.deep.include({ type: "RestPattern" });
    });

    it("serializes a parameter with a default", () => {
      const json = new DefaultPattern(new VariablePattern(new SymbolPrimitive("b")), new NumberPrimitive(2)).toJSON();
      expect(json).to.include({ type: "DefaultPattern" });
      expect(json).to.have.property("value");
    });
  });
  describe("Objects", () => {
    it("serializes a field access", () => {
      expect(new FieldAccess(new Self(), new SymbolPrimitive("x")).toJSON()).to.include({ type: "FieldAccess" });
    });

    it("serializes visibility only when set", () => {
      expect(new Method(new SymbolPrimitive("m"), []).toJSON()).to.not.have.property("visibility");
      expect(new Method(new SymbolPrimitive("m"), [], undefined, false, false, "private").toJSON()).to.include({ visibility: "private" });
      expect(new Attribute(new SymbolPrimitive("x"), new NumberPrimitive(1), undefined, false, "protected").toJSON()).to.include({ visibility: "protected" });
    });
  });
});
