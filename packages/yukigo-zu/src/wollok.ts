import { YukigoWollokParser } from "yukigo-wollok-parser";
import { astToPlantUML, PlantUMLOptions } from "./plantuml.js";

/**
 * Converts Wollok source code directly into PlantUML class and object diagram code.
 */
export function wollokToPlantUML(wollokCode: string, options: PlantUMLOptions = {}): string {
  const parser = new YukigoWollokParser();
  const ast = parser.parse(wollokCode);
  return astToPlantUML(ast, { filterPrelude: true, ...options });
}
