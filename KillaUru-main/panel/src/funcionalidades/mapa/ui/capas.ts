// T045 — capas: configuración MapLibre de la capa de anomalías
// T110 — grupos (FR-056): de lejos, las anomalías cercanas se juntan en un círculo con la cantidad
import type { ExpressionSpecification, GeoJSONSourceSpecification, SymbolLayerSpecification } from 'maplibre-gl'
import { claveIcono, ESTADOS_MAPA, SEVERIDADES } from '../modelo/simbolos'

export const FUENTE_ANOMALIAS = 'anomalias'
export const CAPA_ANOMALIAS = 'anomalias-capa'
export const CAPA_GRUPOS = 'anomalias-grupos'

const ES_GRUPO: ExpressionSpecification = ['has', 'point_count']

/**
 * Fuente con grupos: radio de 48 px y grupos hasta el zoom 14 (desde el 15 todas sueltas). Cada grupo guarda su
 * severidad más alta para pintarse con ese color: de lejos se ve dónde hay anomalías graves y dónde no hay.
 */
export const FUENTE_CON_GRUPOS: Omit<GeoJSONSourceSpecification, 'type' | 'data'> = {
  cluster: true,
  clusterRadius: 48,
  clusterMaxZoom: 14,
  clusterProperties: { severidadMax: ['max', ['get', 'severidad']] },
}

/** Tamaño del ícono: la anomalía seleccionada se ve más grande. */
export function tamanoIcono(idSeleccionada: string | null) {
  return ['case', ['==', ['get', 'id'], idSeleccionada ?? ''], 1.35, 1] as const
}

/** Capa de símbolos: cada anomalía suelta usa el ícono ya calculado en `prepararPropiedades` (propiedad `icono`). */
export function capaAnomalias(idSeleccionada: string | null): SymbolLayerSpecification {
  return {
    id: CAPA_ANOMALIAS,
    type: 'symbol',
    source: FUENTE_ANOMALIAS,
    filter: ['!', ES_GRUPO],
    layout: {
      'icon-image': ['get', 'icono'],
      'icon-size': tamanoIcono(idSeleccionada) as unknown as number,
      'icon-allow-overlap': true,
      // Las más graves encima: se dibujan al final.
      'symbol-sort-key': ['get', 'severidad'],
    },
  }
}

/** Capa de grupos: el ícono `grupo-<severidad>-<cantidad>` se dibuja a pedido (ver `iconoGrupo`), sin fuentes de texto. */
export function capaGrupos(): SymbolLayerSpecification {
  return {
    id: CAPA_GRUPOS,
    type: 'symbol',
    source: FUENTE_ANOMALIAS,
    filter: ES_GRUPO,
    layout: {
      'icon-image': ['concat', 'grupo-', ['get', 'severidadMax'], '-', ['get', 'point_count_abbreviated']],
      'icon-allow-overlap': true,
      'symbol-sort-key': ['get', 'severidadMax'],
    },
  }
}

/** Añade a cada anomalía la clave de su ícono (FR-023). Sin esto la capa no sabe qué dibujar. */
export function prepararPropiedades<T extends GeoJSON.Feature>(features: T[]): T[] {
  return features.map(feature => {
    if (!feature.properties) return feature
    const { estado, severidad } = feature.properties as { estado: string; severidad: number }
    return { ...feature, properties: { ...feature.properties, icono: claveIcono(estado, severidad) } }
  })
}

export function todasLasClaves(): string[] {
  return ESTADOS_MAPA.flatMap(estado => SEVERIDADES.map(severidad => claveIcono(estado, severidad)))
}
