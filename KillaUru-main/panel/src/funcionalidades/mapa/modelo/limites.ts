// FR-021 — el mapa base es un recorte del corredor: fuera de él solo hay fondo vacío. El panel no deja mover ni
// alejar más allá de los límites que trae el propio archivo del mapa. Reglas puras, sin MapLibre.

export interface LimitesArchivo { minLon: number; minLat: number; maxLon: number; maxLat: number }
export type Limites = [[number, number], [number, number]]

/** [suroeste, noreste] del recorte; null si el archivo no trae límites válidos (entonces no se restringe). */
export function limitesDelMapa({ minLon, minLat, maxLon, maxLat }: LimitesArchivo): Limites | null {
  if (!(minLon < maxLon && minLat < maxLat)) return null
  return [[minLon, minLat], [maxLon, maxLat]]
}

const HOLGURA_ANCHO = 0.5
const HOLGURA_ALTO = 0.25

/**
 * Los límites con holgura: las tarjetas flotantes tapan los costados del mapa, y sin holgura el inicio y el final de la
 * vía no se podían arrastrar hasta la parte libre. Medio corredor a cada lado y un cuarto arriba y abajo.
 */
export function conHolgura([[oeste, sur], [este, norte]]: Limites): Limites {
  const ancho = (este - oeste) * HOLGURA_ANCHO, alto = (norte - sur) * HOLGURA_ALTO
  return [[oeste - ancho, sur - alto], [este + ancho, norte + alto]]
}
