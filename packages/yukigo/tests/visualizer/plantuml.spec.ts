import { expect } from "chai";
import {
  Attribute,
  Class,
  Equation,
  Method,
  New,
  NumberPrimitive,
  Object as YuObject,
  Sequence,
  StringPrimitive,
  SymbolPrimitive,
  UnguardedBody,
  VariablePattern,
} from "yukigo-ast";
import { astToPlantUML, wollokToPlantUML } from "../../src/visualizer/index.js";

describe("PlantUML Visualizer", () => {
  describe("astToPlantUML", () => {
    it("should generate PlantUML for a simple class with attributes and methods", () => {
      const field = new Attribute(
        new SymbolPrimitive("energia"),
        new NumberPrimitive(100),
      );

      const method = new Method(
        new SymbolPrimitive("volar"),
        [
          new Equation(
            [new VariablePattern(new SymbolPrimitive("distancia"))],
            new UnguardedBody(new Sequence([])),
          ),
        ],
      );

      const classNode = new Class(
        new SymbolPrimitive("Golondrina"),
        undefined,
        undefined,
        [],
        new Sequence([field, method]),
      );

      const plantUml = astToPlantUML([classNode]);

      expect(plantUml).to.include("@startuml");
      expect(plantUml).to.include("class Golondrina {");
      expect(plantUml).to.include("- energia");
      expect(plantUml).to.include("+ volar(distancia)");
      expect(plantUml).to.include("@enduml");
    });

    it("should generate inheritance relationships between classes", () => {
      const parentClass = new Class(
        new SymbolPrimitive("Ave"),
        undefined,
        undefined,
        [],
        new Sequence([]),
      );

      const childClass = new Class(
        new SymbolPrimitive("Golondrina"),
        new SymbolPrimitive("Ave"),
        undefined,
        [],
        new Sequence([]),
      );

      const plantUml = astToPlantUML([parentClass, childClass]);

      expect(plantUml).to.include("class Ave {");
      expect(plantUml).to.include("class Golondrina {");
      expect(plantUml).to.include("Ave <|-- Golondrina");
    });

    it("should render singleton objects correctly", () => {
      const obj = new YuObject(
        new SymbolPrimitive("pepita"),
        new Sequence([
          new Attribute(
            new SymbolPrimitive("energia"),
            new NumberPrimitive(50),
          ),
          new Method(new SymbolPrimitive("cantar"), [
            new Equation([], new UnguardedBody(new Sequence([]))),
          ]),
        ]),
      );

      const plantUml = astToPlantUML([obj]);

      expect(plantUml).to.include("object pepita {");
      expect(plantUml).to.include("energia = 50");
      expect(plantUml).to.include("+ cantar()");
    });

    it("should detect associations when an attribute instantiates a class", () => {
      const ciudadClass = new Class(
        new SymbolPrimitive("Ciudad"),
        undefined,
        undefined,
        [],
        new Sequence([]),
      );

      const destinoAttr = new Attribute(
        new SymbolPrimitive("destino"),
        new New(new SymbolPrimitive("Ciudad"), []),
      );

      const viajeClass = new Class(
        new SymbolPrimitive("Viaje"),
        undefined,
        undefined,
        [],
        new Sequence([destinoAttr]),
      );

      const plantUml = astToPlantUML([ciudadClass, viajeClass]);

      expect(plantUml).to.include('Viaje --> "1" Ciudad : destino');
    });

    it("should identify abstract methods and classes", () => {
      const abstractMethod = new Method(
        new SymbolPrimitive("atacar"),
        [
          new Equation(
            [new VariablePattern(new SymbolPrimitive("enemigo"))],
            new UnguardedBody(new Sequence([])),
          ),
        ],
        undefined,
        true, // isAbstract = true
      );

      const guerreroClass = new Class(
        new SymbolPrimitive("Guerrero"),
        undefined,
        undefined,
        [],
        new Sequence([abstractMethod]),
      );

      const plantUml = astToPlantUML([guerreroClass]);

      expect(plantUml).to.include("abstract class Guerrero {");
      expect(plantUml).to.include("{abstract} + atacar(enemigo)");
    });
  });

  describe("wollokToPlantUML", () => {
    it("should convert Wollok code with classes, inheritance, attributes and methods", () => {
      const wollokCode = `
        class Ave {
          var energia = 100
          method volar(distancia) {
            energia = energia - distancia
          }
          method comer(gramos) {
            energia = energia + gramos
          }
        }

        class Golondrina inherits Ave {
          var ciudad = "Rosario"
          method cambiarCiudad(nueva) {
            ciudad = nueva
          }
        }

        object pepita inherits Golondrina {
          var amigos = []
          method cantar() = "Pio pio"
        }
      `;

      const plantUml = wollokToPlantUML(wollokCode, { title: "Modelo de Aves" });

      expect(plantUml).to.include("title Modelo de Aves");
      expect(plantUml).to.include("class Ave {");
      expect(plantUml).to.include("- energia");
      expect(plantUml).to.include("+ volar(distancia)");
      expect(plantUml).to.include("+ comer(gramos)");
      expect(plantUml).to.include("class Golondrina {");
      expect(plantUml).to.include("- ciudad");
      expect(plantUml).to.include("+ cambiarCiudad(nueva)");
      expect(plantUml).to.include("object pepita <<Golondrina>> {");
      expect(plantUml).to.include("Ave <|-- Golondrina");
      expect(plantUml).to.include("Golondrina <|-- pepita");
    });

    it("should infer associations from 'new' expressions in Wollok attributes", () => {
      const wollokCode = `
        class Destino {
          var nombre = "Mar del Plata"
        }

        class Viaje {
          var destino = new Destino()
          method iniciar() {}
        }
      `;

      const plantUml = wollokToPlantUML(wollokCode);

      expect(plantUml).to.include("class Destino {");
      expect(plantUml).to.include("class Viaje {");
      expect(plantUml).to.include('Viaje --> "1" Destino : destino');
    });
  });
});
