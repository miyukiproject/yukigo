#!/usr/bin/env node
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { wollokToPlantUML, PlantUMLOptions } from "./index.js";

function printHelp(): void {
  console.log(`
❄️  yukigo-zu (雪語図) v0.1.0
Generador de diagramas PlantUML a partir de código Wollok y AST de Yukigo.

Uso:
  yukigo-zu <archivo.wlk> [archivo_salida.puml] [opciones]

Opciones:
  -d, --direction <TB|LR>        Dirección del diagrama ('TB' o 'LR') [defecto: TB]
  -t, --title <titulo>           Título superior del diagrama
  --no-fields                    Ocultar atributos y campos
  --no-methods                   Ocultar métodos
  --no-associations              Desactivar flechas de asociación automáticas
  --dependencies                 Mostrar dependencias de creación de instancias
  --singleton-style <object|class> Estilo de objetos ('object' o 'class') [defecto: object]
  -h, --help                     Mostrar esta ayuda
  -v, --version                  Mostrar versión

Ejemplos:
  yukigo-zu modelo.wlk
  yukigo-zu modelo.wlk diagrama.puml --direction=LR --title="Modelo de Aves"
  `);
}

function parseCliArgs(args: string[]) {
  const flags: Record<string, any> = {
    showFields: true,
    showMethods: true,
    showAssociations: true,
    showDependencies: false,
    direction: "TB",
    singletonStyle: "object",
  };
  const positional: string[] = [];

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];

    if (arg === "-h" || arg === "--help") {
      printHelp();
      process.exit(0);
    }
    if (arg === "-v" || arg === "--version") {
      console.log("yukigo-zu v0.1.0");
      process.exit(0);
    }
    if (arg.startsWith("--direction=")) {
      flags.direction = arg.split("=")[1];
    } else if (arg === "-d" || arg === "--direction") {
      flags.direction = args[++i];
    } else if (arg.startsWith("--title=")) {
      flags.title = arg.split("=")[1];
    } else if (arg === "-t" || arg === "--title") {
      flags.title = args[++i];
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
  const args = process.argv.slice(2);
  if (args.length === 0) {
    printHelp();
    process.exit(1);
  }

  const { positional, flags } = parseCliArgs(args);
  const inputFilePath = positional[0];
  const outputFilePath = positional[1];

  if (!inputFilePath) {
    console.error("❌ Error: Debes especificar un archivo Wollok (.wlk) de entrada.");
    process.exit(1);
  }

  const fullInputPath = resolve(process.cwd(), inputFilePath);
  let code = "";

  try {
    code = readFileSync(fullInputPath, "utf-8");
  } catch (err: any) {
    console.error(`❌ Error al leer '${fullInputPath}': ${err.message}`);
    process.exit(1);
  }

  try {
    console.log(`❄️  yukigo-zu: Procesando '${inputFilePath}'...`);

    const pumlOptions: PlantUMLOptions = {
      direction: flags.direction,
      title: flags.title,
      showFields: flags.showFields,
      showMethods: flags.showMethods,
      showAssociations: flags.showAssociations,
      showDependencies: flags.showDependencies,
      singletonStyle: flags.singletonStyle,
    };

    const plantUml = wollokToPlantUML(code, pumlOptions);

    if (outputFilePath) {
      const fullOutputPath = resolve(process.cwd(), outputFilePath);
      writeFileSync(fullOutputPath, plantUml, "utf-8");
      console.log(`✔ Diagrama PlantUML guardado en: '${outputFilePath}'`);
    } else {
      console.log("\n--- Diagrama PlantUML Generado ---\n");
      console.log(plantUml);
    }
  } catch (err: any) {
    console.error(`❌ Error al procesar el código Wollok: ${err.message}`);
    process.exit(1);
  }
}

main();
