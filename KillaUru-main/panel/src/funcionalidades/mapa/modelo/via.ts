// FR-021 — la Vía Los Libertadores (PE-28A) sobre el mapa base: trazo, tramo demo y marcas de km. Sale del corredor
// que publica el CDN (contrato cdn.openapi.yaml de 008: vértices [lon, lat, km]). Reglas puras, sin MapLibre.

export type Vertice = [number, number, number]
type Punto = [number, number]
export type Linea = { type: 'Feature'; properties: Record<string, never>; geometry: { type: 'LineString'; coordinates: Punto[] } }
export interface PropiedadesMarca { km: number; etiqueta: string; principal: boolean }
type Marca = { type: 'Feature'; properties: PropiedadesMarca; geometry: { type: 'Point'; coordinates: Punto } }
export interface Manifiesto { archivos: ReadonlyArray<{ tipo: string; url: string }> }

/** Distancia máxima entre un km redondo y su vértice: el corredor real tiene un vértice cada ~50 m. */
const TOLERANCIA_KM = 1
/** Desde más lejos solo se ven estas marcas; las demás aparecen al acercarse. */
const CADA_PRINCIPAL = 50

const linea = (vertices: readonly Vertice[]): Linea => ({
  type: 'Feature', properties: {},
  geometry: { type: 'LineString', coordinates: vertices.map(([lon, lat]): Punto => [lon, lat]) },
})

export function trazoDeLaVia(vertices: readonly Vertice[]): Linea {
  return linea(vertices)
}

export function trazoDelTramo(vertices: readonly Vertice[], { desde, hasta }: { desde: number; hasta: number }): Linea {
  return linea(vertices.filter(([, , km]) => km >= desde && km <= hasta))
}

/** Una marca por cada `cada` km, en el primer vértice que llega a ese km (si está a menos de 1 km). */
export function marcasDeKm(vertices: readonly Vertice[], cada: number) {
  const features: Marca[] = []
  const ultimo = vertices.at(-1)?.[2] ?? 0
  for (let km = 0; km <= ultimo; km += cada) {
    const vertice = vertices.find(([, , kmVertice]) => kmVertice >= km)
    if (!vertice || vertice[2] - km >= TOLERANCIA_KM) continue
    const properties = { km, etiqueta: `km ${km}`, principal: km % CADA_PRINCIPAL === 0 }
    features.push({ type: 'Feature', properties, geometry: { type: 'Point', coordinates: [vertice[0], vertice[1]] } })
  }
  return { type: 'FeatureCollection' as const, features }
}

export function urlDelCorredor(manifiesto: Manifiesto): string | null {
  return manifiesto.archivos.find((archivo) => archivo.tipo === 'corredor')?.url ?? null
}
