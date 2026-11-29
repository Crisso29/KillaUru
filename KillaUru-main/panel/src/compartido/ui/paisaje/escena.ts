import { alturaCrestaEn, trazoCordillera, type CapaCordillera } from './relieve'
import { muestrearCurva, trazoCalzada, type Punto } from './calzada'

/**
 * Composición del paisaje del corredor PE-28A para las pantallas de acceso: cordilleras en capas (más lejos = más
 * claras, perspectiva aérea), nieve en las cumbres más altas y la carretera que baja por el valle hacia el observador.
 * Lienzo de 1600 × 900; el SVG lo recorta para cubrir cualquier ventana (`slice`).
 */
export const ANCHO = 1600
export const ALTO = 900

interface Cordillera {
  /** Variable CSS del color del relieve (cambia con el tema claro u oscuro). */
  color: string
  /** Si lleva nieve en sus cumbres (solo las más lejanas y altas). */
  nevada: boolean
  /** Cumbre más alta de la capa: debajo de ella empieza la franja de nieve. */
  cumbre: number
  trazo: string
}

const CAPAS: Array<Omit<CapaCordillera, 'ancho' | 'puntos'> & { color: string; nevada: boolean }> = [
  { semilla: 11, base: 430, amplitud: 270, aspereza: 0.62, color: 'var(--paisaje-cerro-1)', nevada: true },
  { semilla: 23, base: 530, amplitud: 210, aspereza: 0.58, color: 'var(--paisaje-cerro-2)', nevada: false },
  { semilla: 37, base: 650, amplitud: 170, aspereza: 0.55, color: 'var(--paisaje-cerro-3)', nevada: false },
  { semilla: 71, base: 780, amplitud: 120, aspereza: 0.5, color: 'var(--paisaje-cerro-4)', nevada: false },
]

const PUNTOS = 128

export const CORDILLERAS: Cordillera[] = CAPAS.map(({ color, nevada, ...capa }) => ({
  color,
  nevada,
  cumbre: capa.base - capa.amplitud,
  trazo: trazoCordillera({ ...capa, ancho: ANCHO, puntos: PUNTOS }, ALTO),
}))

/** Donde la carretera trepa la loma más cercana y se pierde detrás de ella (x del lienzo). */
const X_CRESTA = 350
const Y_CRESTA = alturaCrestaEn({ ...CAPAS[CAPAS.length - 1]!, ancho: ANCHO, puntos: PUNTOS }, X_CRESTA)

/**
 * Eje de la carretera: entra por abajo a la izquierda (fuera de la tarjeta, que ocupa el centro), serpentea y sube casi
 * en vertical hasta la cresta, donde se pierde: así el ancho queda de lado a lado y la vía parece alejarse.
 */
const EJE: Punto[] = muestrearCurva([[300, 1000], [20, 850], [430, Y_CRESTA + 200], [X_CRESTA, Y_CRESTA + 2]], 48)

/** Ancho de la calzada junto al observador y en la cresta, donde se pierde de vista (px del lienzo). */
const ANCHO_CERCA = 260
const ANCHO_LEJOS = 34

export const CALZADA = trazoCalzada(EJE, ANCHO_CERCA, ANCHO_LEJOS)

interface Raya {
  desde: Punto
  hasta: Punto
  grosor: number
}

/** Rayas amarillas del centro: un tramo sí y otro no, cada vez más finas con la distancia. */
export const RAYAS: Raya[] = EJE.slice(0, -1).flatMap((desde, indice) => {
  if (indice % 2 === 1) return []
  const grosor = Math.max(0.6, 7 * (1 - indice / (EJE.length - 1)))
  return [{ desde, hasta: EJE[indice + 1]!, grosor }]
})
