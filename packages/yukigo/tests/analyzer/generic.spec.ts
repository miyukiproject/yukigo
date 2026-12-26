import { expect } from "chai";
import { Analyzer, InspectionRule } from "../../src/analyzer/index.js";
import {
  Class,
  Object as AstObject,
  Sequence,
  TypeSignature,
  ParameterizedType,
  SymbolPrimitive,
  SimpleType,
  Function,
} from "yukigo-ast";

describe("Generic Inspections", () => {
  const createTypeSignature = (name: string, params: string[], ret: string) => {
    const identifier = new SymbolPrimitive(name);
    const inputTypes = params.map((p) => {
      const t = new SimpleType(p, []);
      t.toString = () => p;
      return t;
    });

    const returnType = new SimpleType(ret, []);
    returnType.toString = () => ret;

    const body = new ParameterizedType(inputTypes, returnType, []);
    return new TypeSignature(identifier, body);
  };

  it("should allow expectations without args", () => {
    const ast = [new Function(new SymbolPrimitive("func"), [])];
    const rules: InspectionRule[] = [
      {
        binding: "func",
        inspection: "UsesLambda",
        expected: false
      },
    ];
    const analyzer = new Analyzer();
    const results = analyzer.analyze(ast, rules);
    expect(results[0].passed).to.be.true;
  });
  describe("Declares", () => {
    const declares = (ast: unknown[], name: string) =>
      new Analyzer().analyze(ast as never, [{ inspection: "Declares", args: [name], binding: "*", expected: true }])[0].actual;

    it("finds functions, objects and classes, as Mulang's declares does", () => {
      const ast = [
        new Function(new SymbolPrimitive("func"), []),
        new AstObject(new SymbolPrimitive("pepita"), new Sequence([])),
        new Class({ identifier: new SymbolPrimitive("Ave"), includes: [], implementsNodes: [], expression: new Sequence([]) }),
      ];
      expect(declares(ast, "func")).to.be.true;
      expect(declares(ast, "pepita")).to.be.true;
      expect(declares(ast, "Ave")).to.be.true;
      expect(declares(ast, "otro")).to.be.false;
    });

    it("does not count a type signature as a declaration", () => {
      expect(declares([createTypeSignature("f", ["Int"], "Int")], "f")).to.be.false;
    });
  });

  it("has one name per inspection: the old names come only from the Mulang adapter", () => {
    const [result] = new Analyzer().analyze([], [{ inspection: "HasLambda", args: [], binding: "*", expected: false }]);
    expect(result.error).to.equal("Unknown inspection: HasLambda");
  });

  describe("TypesParameterAs", () => {
    it("should find a match when parameter type matches at correct index", () => {
      const ast = [createTypeSignature("f", ["Int", "String"], "Bool")];
      const rules: InspectionRule[] = [
        {
          inspection: "TypesParameterAs",
          binding: "f",
          args: ["0", "Int"],
          expected: true,
        },
      ];
      const analyzer = new Analyzer();
      const results = analyzer.analyze(ast, rules);
      expect(results[0].passed).to.be.true;
    });

    it("should find a match at a specific index (2nd parameter)", () => {
      const ast = [createTypeSignature("f", ["Int", "String"], "Bool")];
      const rules: InspectionRule[] = [
        {
          inspection: "TypesParameterAs",
          binding: "f",
          args: ["1", "String"],
          expected: true,
        },
      ];
      const analyzer = new Analyzer();
      const results = analyzer.analyze(ast, rules);
      expect(results[0].passed).to.be.true;
    });

    it("should NOT pass if parameter index is out of bounds", () => {
      const ast = [createTypeSignature("f", ["Int"], "Bool")];
      const rules: InspectionRule[] = [
        {
          inspection: "TypesParameterAs",
          binding: "f",
          args: ["2", "Int"],
          expected: true,
        },
      ];
      const analyzer = new Analyzer();
      const results = analyzer.analyze(ast, rules);
      expect(results[0].passed).to.be.false;
    });

    it("should NOT pass if type does not match", () => {
      const ast = [createTypeSignature("f", ["Int"], "Bool")];
      const rules: InspectionRule[] = [
        {
          inspection: "TypesParameterAs",
          binding: "f",
          args: ["0", "String"],
          expected: true,
        },
      ];
      const analyzer = new Analyzer();
      const results = analyzer.analyze(ast, rules);
      expect(results[0].passed).to.be.false;
    });

    it("should NOT pass if binding name does not match", () => {
      const ast = [createTypeSignature("g", ["Int"], "Bool")];
      const rules: InspectionRule[] = [
        {
          inspection: "TypesParameterAs",
          binding: "f",
          args: ["0", "Int"],
          expected: true,
        },
      ];
      const analyzer = new Analyzer();
      const results = analyzer.analyze(ast, rules);
      expect(results[0].passed).to.be.false;
    });
  });

  describe("TypesReturnAs", () => {
    it("should find a match when return type matches", () => {
      const ast = [createTypeSignature("f", ["Int"], "Bool")];
      const rules: InspectionRule[] = [
        {
          inspection: "TypesReturnAs",
          binding: "f",
          args: ["Bool"],
          expected: true,
        },
      ];
      const analyzer = new Analyzer();
      const results = analyzer.analyze(ast, rules);
      expect(results[0].passed).to.be.true;
    });

    it("should handle complex return types", () => {
      const ast = [createTypeSignature("f", ["Int"], "(Int, Int)")];
      const rules: InspectionRule[] = [
        {
          inspection: "TypesReturnAs",
          binding: "f",
          args: ["(Int, Int)"],
          expected: true,
        },
      ];
      const analyzer = new Analyzer();
      const results = analyzer.analyze(ast, rules);
      expect(results[0].passed).to.be.true;
    });

    it("should NOT pass if return type does not match", () => {
      const ast = [createTypeSignature("f", ["Int"], "Bool")];
      const rules: InspectionRule[] = [
        {
          inspection: "TypesReturnAs",
          binding: "f",
          args: ["Int"],
          expected: true,
        },
      ];
      const analyzer = new Analyzer();
      const results = analyzer.analyze(ast, rules);
      expect(results[0].passed).to.be.false;
    });

    it("should NOT pass if binding name does not match", () => {
      const ast = [createTypeSignature("g", ["Int"], "Bool")];
      const rules: InspectionRule[] = [
        {
          inspection: "TypesReturnAs",
          binding: "f",
          args: ["Bool"],
          expected: true,
        },
      ];
      const analyzer = new Analyzer();
      const results = analyzer.analyze(ast, rules);
      expect(results[0].passed).to.be.false;
    });
  });
});
