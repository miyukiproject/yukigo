import { YukigoWollokParser } from "yukigo-wollok-parser";
import { astToPlantUML, PlantUMLOptions } from "./plantuml.js";

/**
 * Converts Wollok source code directly into PlantUML class and object diagram code.
 *
 * It parses the Wollok code into a Yukigo AST using the YukigoWollokParser,
 * filters out internal prelude classes, and produces a PlantUML representation.
 *
 * @param wollokCode The Wollok source code string.
 * @param options Configuration options for rendering the PlantUML diagram.
 * @returns The PlantUML diagram source code.
 *
 * @example
 * ```ts
 * const code = `
 *   class Ave {
 *     var energia = 100
 *     method volar(distancia) { energia = energia - distancia * 2 }
 *   }
 *   class Golondrina inherits Ave {
 *     var ciudad = "Buenos Aires"
 *   }
 *   object pepita inherits Golondrina {}
 * `;
 * const plantUml = wollokToPlantUML(code);
 * console.log(plantUml);
 * ```
 */
export function wollokToPlantUML(wollokCode: string, options: PlantUMLOptions = {}): string {
  const parser = new YukigoWollokParser();
  const ast = parser.parse(wollokCode);
  return astToPlantUML(ast, { filterPrelude: true, ...options });
}
