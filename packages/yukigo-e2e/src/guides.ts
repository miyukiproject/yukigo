import { haskell } from "yukigo-haskell-parser";
import { java } from "yukigo-java-parser";
import { prolog } from "yukigo-prolog-parser";
import { wollok } from "yukigo-wollok-parser";
import type { LanguageDefinition, RunOptions } from "yukigo";
import { toyLanguage } from "./toy/language.js";
import type { ExerciseFixture } from "./types.js";

/** How a guide prepares a fixture's code. */
interface GuideCode {
  extrasByGuide?: Record<number, string>;
  postProcessSubject?(code: string, guideId: number): string;
  postProcessTest?(testCode: string, guideId: number): string;
}

/** A guide: its language as a definition, and how it prepares a fixture's code. */
export interface GuideConfig extends GuideCode {
  language(fixture: ExerciseFixture): LanguageDefinition;
  /** Run options for every fixture of the guide; a fixture's `config` overrides them. */
  runOptions?: Partial<RunOptions>;
}

export const guideConfigs: Record<string, GuideConfig> = {
  // Conformance fixtures for the interpreter core; see src/toy/README.md.
  toy: {
    language: (fixture) => toyLanguage({ prelude: fixture.prelude, mapErrors: fixture.mapErrors, resolvers: fixture.resolvers, classOf: fixture.classOf, unit: fixture.unit, modules: fixture.modules, logic: fixture.logic }),
  },
  haskell: {
    language: () => haskell,
  },
  java: {
    language: () => java,
  },
  prolog: {
    language: () => prolog,
    runOptions: { outputMode: "first" },
  },
  wollok: {
    language: () => wollok,
    extrasByGuide: {
      4: `
        object caperucita {
          method vasACasaDeTuAbuelita() = true
          method cuantoPesas() = 80
          method comoEstas() = "Contenta de estar en una clase de programación"
          method deQueColorEsLoQueLlevasEnLaCanasta() = "rojo"
        }
      `,
      43: `
object buenosAires {
  method kilometro() = 0
  override method toString() = "buenosAires"
}

object santaFe {
  method kilometro() = 315
  override method toString() = "santaFe"
}

object rosario {
  method kilometro() = 514
  override method toString() = "rosario"
}

object mercedes {
  method cantar() {
    return "♪ una voz antigua de viento y de sal ♫"
  } 
  
  override method toString() = "mercedes"
}

object anastasia {
  method cantar() {
    return "priiiip priiiip"
  }
  
  method volarEnCirculos() {}
  
  method comerLombriz() {}
  
  override method toString() = "anastasia"
}

object pepita {
  var energia = 100
  var ciudad = rosario
  
  method energia(unaEnergia) { energia = unaEnergia  }
  method energia() = energia
  method ciudad() = ciudad
  
  method cantar() {
    //mumukiConsole.println("pri pri pri")
    return "pri pri pri"
  }
  
  //method saludar() {
  //  return "Hola!"
  //}
  
  method comerLombriz() {
    energia += 20
  }
  
  method comerAlpiste(gramos) {
    energia += gramos * 15
  }
  
  method volarEnCirculos() {
    energia -= 10
  }
  method estasFeliz() {
    return energia > 90
  }
  
  method volarHacia(unaCiudad) {
    energia -= self.distancia(unaCiudad) * 3
    ciudad = unaCiudad
  }
  
  method distancia(unaCiudad) = (ciudad.kilometro() - unaCiudad.kilometro()).abs()
  
  method comerAlpisteYVolarHacia(gramos, unaCiudad) {
    self.comerAlpiste(gramos)
    self.volarHacia(unaCiudad)
  }
  
  override method toString() = "pepita"
}
  `,
    },
  },
};
