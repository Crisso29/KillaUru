// FR-021 — descarga el corredor del CDN y dibuja la Vía Los Libertadores; si algo falla, el mapa sigue sin ella.
import type maplibregl from 'maplibre-gl'
import { entorno } from '@/config/entorno'
import { marcasDeKm, trazoDeLaVia, trazoDelTramo, urlDelCorredor, type Manifiesto, type Vertice } from '../modelo/via'
import { TRAMO_DEMO_KM } from '../modelo/tramoDemo'
import { agregarVia, type DatosVia } from './capasVia'

type Pedir = (url: string) => Promise<{ ok: boolean; json: () => Promise<unknown> }>
const KM_ENTRE_MARCAS = 10

async function leer<T>(pedir: Pedir, url: string): Promise<T | null> {
  const respuesta = await pedir(url)
  return respuesta.ok ? (await respuesta.json()) as T : null
}

/** El manifiesto está junto al archivo del mapa y dice dónde está el corredor de la versión publicada. */
export async function descargarVia(urlPmtiles: string, pedir: Pedir = fetch): Promise<DatosVia | null> {
  try {
    const manifiesto = await leer<Manifiesto>(pedir, new URL('manifiesto.json', urlPmtiles).toString())
    const url = manifiesto && urlDelCorredor(manifiesto)
    const corredor = url ? await leer<{ vertices: Vertice[] }>(pedir, url) : null
    if (!corredor) return null
    const { vertices } = corredor
    return { via: trazoDeLaVia(vertices), tramo: trazoDelTramo(vertices, TRAMO_DEMO_KM), km: marcasDeKm(vertices, KM_ENTRE_MARCAS) }
  } catch {
    return null
  }
}

/**
 * Dibuja la vía al llegar los datos y en cada carga de estilo (cambiar de estilo borra las capas). No se usa
 * isStyleLoaded(): responde false mientras bajan teselas, y la vía no llegaba a dibujarse nunca.
 */
export function prepararVia(mapa: maplibregl.Map, descargar = () => descargarVia(entorno.urlPmtiles)) {
  let datos: DatosVia | null = null
  let estiloCargado = false
  const pintar = () => { if (datos && estiloCargado) agregarVia(mapa, datos) }
  mapa.on('style.load', () => { estiloCargado = true; pintar() })
  void descargar().then((descargados) => { datos = descargados; pintar() })
}
