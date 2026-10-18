import { expect } from "chai";
import {
  ASTNode,
  Class,
  ForLoop,
  NumberPrimitive,
  Sequence,
  SourceLocation,
  StringPrimitive,
  SymbolPrimitive,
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
    expect(node.implementsNode).to.be.undefined;
    expect(node.includes).to.deep.equal([]);
  });

});