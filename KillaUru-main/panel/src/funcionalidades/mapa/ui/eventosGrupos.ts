// T110 — grupos en el mapa (FR-056): dibuja a pedido el ícono de cada grupo, lo repinta al cambiar el tema y,
// al tocar un grupo, acerca hasta separarlo.
import type maplibregl from 'maplibre-gl'
import { esClaveGrupo, leerClaveGrupo } from '../modelo/grupos'
import type { Coordenadas } from '../modelo/camara'
import { CAPA_GRUPOS, FUENTE_ANOMALIAS } from './capas'
import { dibujarGrupo } from './iconoGrupo'
import { RELACION_PIXELES } from './iconos'
import { abrirGrupo } from './movimientos'
import { repintarIconos } from './repintarIconos'

export function escucharGrupos(mapa: maplibregl.Map) {
  mapa.on('styleimagemissing', ({ id }) => {
    const grupo = leerClaveGrupo(id)
    if (grupo && !mapa.hasImage(id)) mapa.addImage(id, dibujarGrupo(grupo), { pixelRatio: RELACION_PIXELES })
  })
  mapa.on('click', CAPA_GRUPOS, (evento) => {
    const grupo = evento.features?.[0]
    const fuente = mapa.getSource(FUENTE_ANOMALIAS) as maplibregl.GeoJSONSource | undefined
    if (!grupo || !fuente || grupo.geometry.type !== 'Point') return
    void abrirGrupo(mapa, fuente, grupo.properties.cluster_id as number, grupo.geometry.coordinates as Coordenadas)
  })
  mapa.on('mouseenter', CAPA_GRUPOS, () => { mapa.getCanvas().style.cursor = 'pointer' })
  mapa.on('mouseleave', CAPA_GRUPOS, () => { mapa.getCanvas().style.cursor = '' })
}

/** FR-054: con el tema nuevo, los grupos ya dibujados se repintan con sus colores. */
export function repintarGrupos(mapa: maplibregl.Map | null) {
  if (!mapa) return
  const claves = mapa.listImages().filter(esClaveGrupo)
  const iconos = claves.flatMap((clave) => {
    const grupo = leerClaveGrupo(clave)
    return grupo ? [{ clave, datos: dibujarGrupo(grupo) }] : []
  })
  repintarIconos(mapa, iconos)
}
