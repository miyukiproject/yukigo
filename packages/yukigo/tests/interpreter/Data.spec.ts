import { expect } from "chai";
import { YuData, YuNumber, type DataConstructor } from "../../src/index.js";

const ctor = (name: string, fields: number, index = 0): DataConstructor => ({
  name,
  typeName: "T",
  index,
  fieldNames: Array.from({ length: fields }, () => undefined),
});

describe("Data values", () => {
  it("write a nullary constructor as its name", () => {
    expect(new YuData(ctor("Red", 0), []).toString()).to.equal("Red");
  });

  it("write their fields after the constructor, a nested one with fields in parentheses", () => {
    const leaf = new YuData(ctor("Leaf", 0), []);
    const inner = new YuData(ctor("Q", 1), [new YuNumber(1)]);
    const value = new YuData(ctor("Node", 3), [inner, leaf, new YuNumber(3)]);
    expect(value.toString()).to.equal("Node (Q 1) Leaf 3");
  });

  it("have their type name as their type", () => {
    expect(new YuData(ctor("Red", 0), []).getType()).to.equal("T");
  });
});
