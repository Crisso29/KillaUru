import type { Modo } from './paletas'

/** Tamaño en que se pintan las capas: ancho y alto en píxeles CSS, y `dpr` (píxeles reales por cada píxel CSS). */
export interface Medida { ancho: number; alto: number; dpr: number }

/**
 * Cuánto más grande puede pedirse el paisaje sin repintarlo. Estirar un 25 % no se nota: el paisaje es niebla,
 * degradados y montes suaves. Más que eso ya se vería borroso.
 */
const ESTIRAR_HASTA = 1.25

/**
 * ¿Hay que volver a pintar las capas, o basta estirar lo ya pintado? Se compara el ancho en píxeles reales
 * (CSS × densidad): con el zoom, el ancho CSS baja y la densidad sube en la misma proporción, así que el zoom nunca
 * repinta. Achicar tampoco: el navegador reduce la imagen sin perder nitidez. Solo repinta si faltan píxeles.
 */
export function hayQueRepintar(pintado: Medida, nueva: Medida): boolean {
  return nueva.ancho * nueva.dpr > pintado.ancho * pintado.dpr * ESTIRAR_HASTA
}

export const otroModo = (modo: Modo): Modo => (modo === 'noche' ? 'dia' : 'noche')

/** Las capas guardadas valen solo para el tema y la medida con que se pintaron. */
export const claveCapas = (modo: Modo, { ancho, alto, dpr }: Medida): string => `${modo}|${ancho}|${alto}|${dpr}`
