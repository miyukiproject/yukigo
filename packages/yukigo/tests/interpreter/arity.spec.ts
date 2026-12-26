import { expect } from "chai";
import { DefaultPattern, NumberPrimitive, type Pattern, RestPattern, SymbolPrimitive, VariablePattern } from "yukigo-ast";
import { arityError, describeArity } from "../../src/interpreter/components/runtimes/arity.js";
import { YuNumber } from "../../src/interpreter/primitives/index.js";

const v = (name: string) => new VariablePattern(new SymbolPrimitive(name));
const d = (name: string) => new DefaultPattern(v(name), new NumberPrimitive(0));
const r = (name: string) => new RestPattern(new SymbolPrimitive(name));
const eqs = (...lists: Pattern[][]) => lists.map((patterns) => ({ patterns }));
const one = new YuNumber(1);

describe("Arity", () => {
  it("describes one fixed arity", () => {
    expect(describeArity(eqs([v("a"), v("b")]))).to.equal("takes 2 arguments");
    expect(describeArity(eqs([v("a")]))).to.equal("takes 1 argument");
  });

  it("describes equations of different arities", () => {
    expect(describeArity(eqs([v("a")], [v("a"), v("b")]))).to.equal("takes 1 or 2 arguments");
  });

  it("describes defaults and rest parameters", () => {
    expect(describeArity(eqs([d("a"), d("b")]))).to.equal("takes 0 to 2 arguments");
    expect(describeArity(eqs([v("a"), r("xs")]))).to.equal("takes at least 1 argument");
  });

  it("names the function and the count it got", () => {
    expect(arityError("f", eqs([v("a"), v("b")]), [one]).message).to.match(/\[Call\] 'f' takes 2 arguments, got 1/);
  });

  it("says what is wrong with a named argument", () => {
    const named = new Map([["z", one]]);
    expect(arityError("f", eqs([d("x")]), [], named).message).to.match(/'f' has no parameter 'z'/);
    expect(arityError("f", eqs([d("x")]), [one], new Map([["x", one]])).message).to.match(/'f' got 'x' twice/);
  });
});
