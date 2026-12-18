import { expect } from "chai";
import {
  Equation,
  Function,
  Import,
  NumberPrimitive,
  Sequence,
  SymbolPrimitive,
  UnguardedBody,
} from "yukigo-ast";
import { EnvBuilderVisitor } from "../../src/interpreter/components/EnvBuilder.js";
import { RuntimeContext } from "../../src/interpreter/components/RuntimeContext.js";

const sym = (name: string) => new SymbolPrimitive(name);
const one = (name: string) =>
  new Function(sym(name), [new Equation([], new UnguardedBody(new Sequence([new NumberPrimitive(1)])))]);
const modules = new Map([["Math", ["double", "triple"]]]);

const build = (...imports: Import[]): RuntimeContext => {
  const ctx = new RuntimeContext({ modules });
  new EnvBuilderVisitor(ctx).build([...imports, one("double"), one("triple")]);
  return ctx;
};

describe("Import", () => {
  it("binds the module's names under the module, even before they are declared", () => {
    const ctx = build(new Import(sym("Math")));
    expect(ctx.isDefined("Math.double")).to.equal(true);
    expect(ctx.isDefined("Math.triple")).to.equal(true);
  });

  it("binds only the listed names, under the alias", () => {
    const ctx = build(new Import(sym("Math"), { alias: sym("M"), names: [sym("double")] }));
    expect(ctx.isDefined("M.double")).to.equal(true);
    expect(ctx.isDefined("M.triple")).to.equal(false);
  });

  it("rejects an unknown module", () => {
    expect(() => build(new Import(sym("Nope")))).to.throw("[Import] Unknown module: Nope");
  });

  it("rejects a name the module does not export", () => {
    expect(() => build(new Import(sym("Math"), { names: [sym("half")] }))).to.throw(
      "[Import] Module Math does not export 'half'",
    );
  });
});
