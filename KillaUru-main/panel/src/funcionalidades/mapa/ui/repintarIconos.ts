// T106 — los íconos del mapa se dibujan con los colores del tema; al cambiar de tema hay que volver a dibujarlos
import type maplibregl from 'maplibre-gl'

export type MapaConIconos = Pick<maplibregl.Map, 'hasImage' | 'updateImage'>
type IconoMapa = { clave: string; datos: ImageData }

/** Reemplaza solo los íconos ya cargados; los que falten los agrega la carga del estilo (`agregarCapaAnomalias`). */
export function repintarIconos(mapa: MapaConIconos | null, iconos: IconoMapa[]): void {
  if (!mapa) return
  for (const { clave, datos } of iconos) {
    if (mapa.hasImage(clave)) mapa.updateImage(clave, datos)
  }
}
