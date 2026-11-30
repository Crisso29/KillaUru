// FR-021 — capas de la Vía Los Libertadores: halo del tramo demo, la vía (borde + relleno) y marcas de km.
// Colores de tokens.css: --road-fill, --road-case, --route y --ink-2 (el mapa base no cambia con el tema).
import type maplibregl from 'maplibre-gl'
import type { FilterSpecification, GeoJSONSourceSpecification, LayerSpecification } from 'maplibre-gl'
import type { Linea, marcasDeKm } from '../modelo/via'
import { CAPA_GRUPOS, CAPA_ANOMALIAS } from './capas'

export interface DatosVia { via: Linea; tramo: Linea; km: ReturnType<typeof marcasDeKm> }

const COLOR = { relleno: '#F5C451', borde: '#9C6810', tramo: '#0F5C70', texto: '#3D4F57' } as const
const FUENTES = { via: 'via', tramo: 'via-tramo', km: 'via-km' } as const
/** Las marcas que no son múltiplo de 50 aparecen al acercarse. */
const ZOOM_KM_SECUNDARIOS = 11

const ancho = (lejos: number, cerca: number) =>
  ['interpolate', ['linear'], ['zoom'], 8, lejos, 14, cerca] as unknown as number

const lineas: LayerSpecification[] = [
  { id: 'via-tramo', type: 'line', source: FUENTES.tramo, layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': COLOR.tramo, 'line-opacity': 0.3, 'line-width': ancho(10, 26) } },
  { id: 'via-borde', type: 'line', source: FUENTES.via, layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': COLOR.borde, 'line-width': ancho(3.5, 11) } },
  { id: 'via-linea', type: 'line', source: FUENTES.via, layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': COLOR.relleno, 'line-width': ancho(2, 7) } },
]

function capasKm(principal: boolean, conTexto: boolean): LayerSpecification[] {
  const sufijo = principal ? 'principal' : 'secundario'
  const filtro: FilterSpecification = ['==', ['get', 'principal'], principal]
  const comun = { source: FUENTES.km, filter: filtro, minzoom: principal ? 0 : ZOOM_KM_SECUNDARIOS }
  const punto: LayerSpecification = { id: `via-km-punto-${sufijo}`, type: 'circle', ...comun,
    paint: { 'circle-radius': 3.5, 'circle-color': '#FFFFFF', 'circle-stroke-color': COLOR.borde, 'circle-stroke-width': 1.5 } }
  const texto: LayerSpecification = { id: `via-km-texto-${sufijo}`, type: 'symbol', ...comun,
    layout: { 'text-field': ['get', 'etiqueta'], 'text-font': ['Noto Sans Regular'], 'text-size': 11, 'text-anchor': 'left', 'text-offset': [0.8, 0] },
    paint: { 'text-color': COLOR.texto, 'text-halo-color': '#FFFFFF', 'text-halo-width': 1.5 } }
  return conTexto ? [punto, texto] : [punto]
}

/** Agrega fuentes y capas una sola vez, debajo de las anomalías. Sin `glyphs` (estilo de respaldo) no hay etiquetas. */
export function agregarVia(mapa: maplibregl.Map, datos: DatosVia) {
  const fuentes: Array<[string, unknown]> = [[FUENTES.via, datos.via], [FUENTES.tramo, datos.tramo], [FUENTES.km, datos.km]]
  for (const [id, data] of fuentes) {
    if (!mapa.getSource(id)) mapa.addSource(id, { type: 'geojson', data: data as GeoJSONSourceSpecification['data'] })
  }
  const conTexto = Boolean(mapa.getStyle().glyphs)
  const antesDe = [CAPA_GRUPOS, CAPA_ANOMALIAS].find((id) => mapa.getLayer(id))
  for (const capa of [...lineas, ...capasKm(true, conTexto), ...capasKm(false, conTexto)]) {
    if (!mapa.getLayer(capa.id)) mapa.addLayer(capa, antesDe)
  }
}
