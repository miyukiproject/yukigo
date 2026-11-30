# ❄️ yukigo-zu (雪語図)

> Generador visual de diagramas PlantUML a partir de AST de Yukigo y código fuente Wollok.

## 🚀 Instalación y Uso

### CLI

Podés ejecutar la herramienta directamente usando `npx`:

```bash
# Mostrar diagrama PlantUML en consola:
npx yukigo-zu modelo.wlk

# Guardar salida en un archivo .puml:
npx yukigo-zu modelo.wlk diagrama.puml
```

Opciones disponibles:
* `-d, --direction <TB|LR>`: Dirección del diagrama (Top-to-Bottom o Left-to-Right).
* `-t, --title <titulo>`: Agrega un título superior al diagrama.
* `--no-fields`: Oculta los atributos/campos.
* `--no-methods`: Oculta los métodos.
* `--no-associations`: Desactiva las flechas de asociación deducidas de `new`.
* `--dependencies`: Muestra flechas de dependencia de creación (`..> <<creates>>`).
* `--singleton-style <object|class>`: Representa singletons como objetos de PlantUML (`object`) o clases estereotipadas (`class <<singleton>>`).

### API Programática (TypeScript / JavaScript)

```ts
import { wollokToPlantUML, astToPlantUML } from "yukigo-zu";

const wollokCode = `
  class Ave {
    var energia = 100
    method volar(distancia) { energia = energia - distancia }
  }

  class Golondrina inherits Ave {
    var ciudad = "Rosario"
  }

  object pepita inherits Golondrina {}
`;

// A partir de código Wollok:
const plantUml = wollokToPlantUML(wollokCode, {
  title: "Modelo de Aves",
  direction: "TB",
});

console.log(plantUml);
```

## ✨ Características

* **Clases y Métodos Abstractos**: detecta clases y métodos sin cuerpo o abstractos (`abstract class`, `{abstract}`).
* **Objetos y Singletons**: soporte completo para Well-Known Objects de Wollok (`object pepita <<Golondrina>>`).
* **Herencia y Mixins**: genera flechas de herencia (`<|--`) y mixins (`<|.. : <<mixed with>>`).
* **Asociaciones Automáticas**: cuando un atributo se inicializa con `new Clase()`, infiere la flecha de asociación `ClaseA --> "1" ClaseB : atributo`.
* **Filtro de Prelude**: excluye automáticamente las clases y singletons internos de la biblioteca estándar de Wollok (`wollok.lang.*`, `Exception`, `calendar`, `console`, etc.).
