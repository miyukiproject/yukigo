#!/usr/bin/env node
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { wollokToPlantUML } from "../packages/yukigo/src/visualizer/index.js";

function printUsage() {
  console.log(`
Uso:
  npx tsx scripts/wollokToPlantUML.ts <archivo.wlk> [archivo_salida.puml] [opciones]

Opciones:
  --direction=TB|LR         Dirección del diagrama (Top-to-Bottom o Left-to-Right)
  --no-fields               Oculta los atributos/campos
  --no-methods              Oculta los métodos
  --no-associations         No infiere flechas de asociación entre clases
  --dependencies            Muestra dependencias de creación (instanciaciones en métodos)
  --singleton-style=class   Representa objetos como clases con estereotipo <<singleton>>
  --title="Mi Diagrama"     Agrega un título al diagrama

Ejemplo:
  npx tsx scripts/wollokToPlantUML.ts ejemplo.wlk diagrama.puml
  `);
}

function parseArgs() {
  const args = process.argv.slice(2);
  if (args.length === 0 || args.includes("-h") || args.includes("--help")) {
    printUsage();
    process.exit(0);
  }

  const flags: Record<string, any> = {};
  const positional: string[] = [];

  for (const arg of args) {
    if (arg.startsWith("--direction=")) {
      flags.direction = arg.split("=")[1];
    } else if (arg.startsWith("--title=")) {
      flags.title = arg.split("=")[1];
    } else if (arg === "--no-fields") {
      flags.showFields = false;
    } else if (arg === "--no-methods") {
      flags.showMethods = false;
    } else if (arg === "--no-associations") {
      flags.showAssociations = false;
    } else if (arg === "--dependencies") {
      flags.showDependencies = true;
    } else if (arg.startsWith("--singleton-style=")) {
      flags.singletonStyle = arg.split("=")[1];
    } else if (!arg.startsWith("-")) {
      positional.push(arg);
    }
  }

  return { positional, flags };
}

function main() {
  const { positional, flags } = parseArgs();
  const inputFilePath = positional[0];
  const outputFilePath = positional[1];

  if (!inputFilePath) {
    console.error("Error: Debes especificar un archivo Wollok de entrada.");
    process.exit(1);
  }

  const fullInputPath = resolve(process.cwd(), inputFilePath);
  let code: string;
  try {
    code = readFileSync(fullInputPath, "utf-8");
  } catch (err: any) {
    console.error(`Error al leer archivo '${fullInputPath}': ${err.message}`);
    process.exit(1);
  }

  try {
    console.log(`Parseando código Wollok desde: ${inputFilePath}...`);
    const plantUml = wollokToPlantUML(code, flags);

    if (outputFilePath) {
      const fullOutputPath = resolve(process.cwd(), outputFilePath);
      writeFileSync(fullOutputPath, plantUml, "utf-8");
      console.log(`✔ Diagrama PlantUML guardado en: ${outputFilePath}`);
    } else {
      console.log("\n--- Diagrama PlantUML Generado ---\n");
      console.log(plantUml);
    }
  } catch (err: any) {
    console.error(`Error al procesar el código Wollok: ${err.message}`);
    process.exit(1);
  }
}

main();
