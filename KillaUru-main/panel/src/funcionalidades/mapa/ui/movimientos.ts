// T109, T110 — mover la cámara como en un mapa de navegación: volar a la anomalía elegida y abrir un grupo
// (FR-055, FR-056). Recibe solo lo que usa del mapa, para probarlo sin WebGL.
import { camaraHacia, coordenadasDe, type Coordenadas } from '../modelo/camara'

export interface MapaQueSeMueve {
  getZoom(): number
  flyTo(opciones: { center: Coordenadas; zoom: number; essential: boolean }): unknown
  easeTo(opciones: { center: Coordenadas; zoom: number }): unknown
}

export interface FuenteConGrupos {
  getClusterExpansionZoom(idGrupo: number): Promise<number>
}

/**
 * Vuela hasta la anomalía. `essential: false`: si el sistema pide reducir el movimiento, MapLibre salta sin animar.
 * @returns false si la anomalía no está entre los datos y la cámara no se movió.
 */
export function volarAAnomalia(mapa: MapaQueSeMueve, features: Parameters<typeof coordenadasDe>[0], id: string): boolean {
  const centro = coordenadasDe(features, id)
  if (!centro) return false
  mapa.flyTo({ ...camaraHacia(centro, mapa.getZoom()), essential: false })
  return true
}

/** Acerca justo hasta el zoom en que el grupo se separa en sus anomalías. */
export async function abrirGrupo(mapa: MapaQueSeMueve, fuente: FuenteConGrupos, idGrupo: number, centro: Coordenadas) {
  const zoom = await fuente.getClusterExpansionZoom(idGrupo)
  mapa.easeTo({ center: centro, zoom })
}
