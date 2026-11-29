// T109 — a dónde va la cámara al elegir una anomalía (FR-055). Reglas puras, sin MapLibre.

export type Coordenadas = [number, number]

/** Zoom en que se ve la calle y la anomalía ya no está dentro de un grupo (los grupos se forman hasta el 14). */
export const ZOOM_DETALLE = 16

interface FeaturePunto {
  geometry: { type: string; coordinates: unknown }
  properties: { id?: unknown } | null
}

/** Punto [lon, lat] de la anomalía con ese id, o null si no está entre los datos (p. ej. la ocultó un filtro). */
export function coordenadasDe(features: readonly FeaturePunto[], id: string): Coordenadas | null {
  const feature = features.find((punto) => punto.properties?.id === id && punto.geometry.type === 'Point')
  return feature ? (feature.geometry.coordinates as Coordenadas) : null
}

/** Centra en el punto y acerca hasta [ZOOM_DETALLE]; si ya se estaba más cerca, no aleja. */
export function camaraHacia(centro: Coordenadas, zoomActual: number): { center: Coordenadas; zoom: number } {
  return { center: centro, zoom: Math.max(zoomActual, ZOOM_DETALLE) }
}
