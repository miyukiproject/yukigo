import { expect } from "chai";
import { RuntimeContext } from "../../src/interpreter/components/RuntimeContext.js";
import { classResolver } from "../../src/interpreter/components/dispatch/MethodResolver.js";
import {
  RuntimeClass,
  RuntimeFunction,
  YuNumber,
} from "../../src/interpreter/primitives/index.js";

const method = (name: string) => new RuntimeFunction(0, [], name);

describe("classResolver", () => {
  const ctx = new RuntimeContext();
  const integer = new RuntimeClass("Integer", new Map(), new Map([["even/0", method("even")]]), []);
  ctx.defineGlobal("Integer", integer);

  it("takes a function that picks the class from the value itself", () => {
    const resolver = classResolver((value) =>
      value.kind === "Number" && Number.isInteger(value.toJSON()) ? "Integer" : undefined,
    );
    const match = resolver.resolve({ receiver: new YuNumber(4), selector: "even", arity: 0 }, ctx);
    expect(match?.kind).to.equal("method");
    expect(match?.kind === "method" && match.receiverClass).to.equal(integer);
    expect(resolver.resolve({ receiver: new YuNumber(4.5), selector: "even", arity: 0 }, ctx)).to.equal(undefined);
  });
});
