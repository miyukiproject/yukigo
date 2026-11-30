class Ave {
  var energia = 100
  method volar(distancia) {
    energia = energia - distancia * 2
  }
  method comer(gramos) {
    energia = energia + gramos * 4
  }
}

class Golondrina inherits Ave {
  var ciudad = "Rosario"
  method cambiarCiudad(nueva) {
    ciudad = nueva
  }
}

class Ciudad {
  var nombre = "Rosario"
}

class Entrenador {
  var aveFavorita = new Golondrina()
  var ciudadNatal = new Ciudad()
  method entrenar(km) {
    aveFavorita.volar(km)
  }
}

object pepita inherits Golondrina {
  var amigos = []
  method cantar() = "Pio pio"
}
