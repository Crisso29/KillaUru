// FR-021 — el mapa base es un recorte del corredor: fuera de él solo hay fondo vacío. El panel no deja mover ni
// alejar más allá de los límites que trae el propio archivo del mapa. Reglas puras, sin MapLibre.

export interface LimitesArchivo { minLon: number; minLat: number; maxLon: number; maxLat: number }
export type Limites = [[number, number], [number, number]]

/** [suroeste, noreste] del recorte; null si el archivo no trae límites válidos (entonces no se restringe). */
export function limitesDelMapa({ minLon, minLat, maxLon, maxLat }: LimitesArchivo): Limites | null {
  if (!(minLon < maxLon && minLat < maxLat)) return null
  return [[minLon, minLat], [maxLon, maxLat]]
}
