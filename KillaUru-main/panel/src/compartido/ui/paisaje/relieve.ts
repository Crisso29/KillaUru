/**
 * Relieve de las cordilleras del fondo de acceso, calculado en el navegador: no se descarga ninguna imagen (FR-001,
 * RNF-16 costo cero) y la misma semilla dibuja siempre el mismo paisaje.
 */
export interface CapaCordillera {
  /** Semilla del generador: cambia la forma de la cordillera sin cambiar su franja. */
  semilla: number
  /** Línea más baja de las cumbres (coordenada y del lienzo). */
  base: number
  /** Cuánto pueden subir las cumbres sobre la base. */
  amplitud: number
  /** Cuánto se conserva el salto en cada pasada (0,4 = lomas suaves; 0,7 = crestas quebradas de alta montaña). */
  aspereza: number
  /** Ancho del lienzo. */
  ancho: number
  /** Tramos del perfil; más tramos = crestas más finas. */
  puntos: number
}

/** Generador pseudoaleatorio determinista (mulberry32): mismo número de partida, misma serie entre 0 y 1. */
function generador(semilla: number): () => number {
  let estado = semilla >>> 0
  return () => {
    estado = (estado + 0x6d2b79f5) >>> 0
    let mezcla = Math.imul(estado ^ (estado >>> 15), 1 | estado)
    mezcla = (mezcla + Math.imul(mezcla ^ (mezcla >>> 7), 61 | mezcla)) ^ mezcla
    return ((mezcla ^ (mezcla >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * Desplazamiento del punto medio: cada pasada parte los tramos en dos y mueve el centro al azar; el salto se
 * multiplica por la aspereza en cada pasada. Así salen las crestas irregulares de una cordillera real.
 */
function perfilAleatorio(puntos: number, aspereza: number, azar: () => number): number[] {
  const perfil = Array.from({ length: puntos + 1 }, () => 0)
  perfil[0] = azar()
  perfil[puntos] = azar()
  for (let paso = puntos, salto = 1; paso > 1; paso /= 2, salto *= aspereza) {
    for (let inicio = 0; inicio < puntos; inicio += paso) {
      const medio = inicio + paso / 2
      perfil[medio] = (perfil[inicio]! + perfil[inicio + paso]!) / 2 + (azar() - 0.5) * salto
    }
  }
  return perfil
}

/** Estira el perfil a [0, 1]: la cumbre más alta llega al techo de la franja y el paso más bajo a la base. */
function normalizar(perfil: number[]): number[] {
  const [minimo, maximo] = [Math.min(...perfil), Math.max(...perfil)]
  const rango = maximo - minimo || 1
  return perfil.map((valor) => (valor - minimo) / rango)
}

/** Altura (y) de cada punto de la cresta, dentro de [base − amplitud, base]. `puntos` debe ser potencia de 2. */
export function alturasCordillera(capa: CapaCordillera): number[] {
  const azar = generador(capa.semilla)
  return normalizar(perfilAleatorio(capa.puntos, capa.aspereza, azar)).map((valor) => capa.base - valor * capa.amplitud)
}

/** Altura de la cresta en la coordenada `x`, interpolada en línea recta entre los dos puntos vecinos del perfil. */
export function alturaCrestaEn(capa: CapaCordillera, x: number): number {
  const alturas = alturasCordillera(capa)
  const posicion = Math.min(Math.max(x / (capa.ancho / capa.puntos), 0), capa.puntos)
  const izquierda = Math.floor(posicion)
  const derecha = Math.min(izquierda + 1, capa.puntos)
  return alturas[izquierda]! + (alturas[derecha]! - alturas[izquierda]!) * (posicion - izquierda)
}

/** Trazo SVG cerrado de la cordillera: la cresta y luego el borde inferior del lienzo, para rellenarla. */
export function trazoCordillera(capa: CapaCordillera, alto: number): string {
  const tramo = capa.ancho / capa.puntos
  const cresta = alturasCordillera(capa).map((y, indice) => `${indice === 0 ? 'M' : 'L'}${round(indice * tramo)} ${round(y)}`)
  return `${cresta.join(' ')} L${capa.ancho} ${alto} L0 ${alto}Z`
}

const round = (valor: number) => Math.round(valor * 10) / 10
