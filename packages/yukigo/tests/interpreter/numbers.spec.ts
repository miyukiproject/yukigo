import { expect } from "chai";
import { bounded, decimal, NumericTypes, real, unbounded } from "../../src/index.js";

const types = new NumericTypes({
  types: { Integer: unbounded(), Double: real(), int: bounded(32), byte: bounded(8), word: bounded(16, { unsigned: true }), long: bounded(64), Float: real({ single: true }), Dec: decimal(2) },
  literals: { integer: "Integer", real: "Double" },
});

describe("Numeric domains", () => {
  it("keeps unbounded integers as numbers until they need a bigint", () => {
    const integer = types.get("Integer");
    expect(integer.multiply(3, 4)).to.equal(12);
    expect(integer.multiply(4294967296, 4294967296)).to.equal(18446744073709551616n);
    expect(integer.minus(18446744073709551616n, 18446744073709551611n)).to.equal(5);
  });

  it("wraps bounded integers in two's complement", () => {
    expect(types.get("int").plus(2147483647, 1)).to.equal(-2147483648);
    expect(types.get("int").multiply(65537, 65537)).to.equal(131073);
    expect(types.get("byte").plus(127, 1)).to.equal(-128);
    expect(types.get("word").minus(0, 1)).to.equal(65535);
    expect(types.get("long").plus(9223372036854775807n, 1)).to.equal(-9223372036854775808n);
  });

  it("rounds single floats and decimals", () => {
    expect(types.get("Float").normalize(0.1)).to.equal(Math.fround(0.1));
    expect(types.get("Dec").plus(0.1, 0.2)).to.equal(0.3);
    expect(types.get("Dec").normalize(7)).to.equal(7);
  });

  it("promotes to the wider type without an order", () => {
    expect(types.common(types.get("int"), types.get("Integer")).name).to.equal("Integer");
    expect(types.common(types.get("Integer"), types.get("Float")).name).to.equal("Float");
    expect(types.common(types.get("Float"), types.get("Double")).name).to.equal("Double");
    expect(types.common(types.get("byte"), types.get("long")).name).to.equal("long");
  });

  it("gives literals the integer or the real type", () => {
    expect(types.literal(3).name).to.equal("Integer");
    expect(types.literal(10n ** 30n).name).to.equal("Integer");
    expect(types.literal(2.5).name).to.equal("Double");
  });

  it("divides integers toward zero or toward negative infinity", () => {
    const integer = types.get("Integer");
    expect([integer.quotient(-7, 2), integer.remainder(-7, 2)]).to.deep.equal([-3, -1]);
    expect([integer.floorDivide(-7, 2), integer.modulo(-7, 2)]).to.deep.equal([-4, 1]);
    expect(integer.modulo(7, -2)).to.equal(-1);
    expect(integer.quotient(18446744073709551616n, 3)).to.equal(6148914691236517205n);
    expect(types.get("int").quotient(-2147483648, -1)).to.equal(-2147483648);
    expect(types.get("Double").modulo(-5.5, 2)).to.equal(0.5);
  });

  it("applies bitwise operators at each type's width", () => {
    expect(types.get("int").bitwise("BitwiseLeftShift", 1, 32)).to.equal(1);
    expect(types.get("int").bitwise("BitwiseUnsignedRightShift", -1, 28)).to.equal(15);
    expect(types.get("long").bitwise("BitwiseLeftShift", 1, 40)).to.equal(1099511627776);
    expect(types.get("long").bitwise("BitwiseUnsignedRightShift", -1, 60)).to.equal(15);
    expect(types.get("Integer").bitwise("BitwiseLeftShift", 1, 70)).to.equal(1180591620717411303424n);
    expect(types.get("int").bitNot(0)).to.equal(-1);
  });
});
