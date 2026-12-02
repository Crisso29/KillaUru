// T045 — crea el mapa MapLibre + PMTiles una sola vez y avisa cuando está listo (FR-021, R-010)
import { useEffect, useRef, useState } from 'react'
import maplibregl, { type StyleSpecification } from 'maplibre-gl'
import { PMTiles, Protocol } from 'pmtiles'
import { entorno } from '@/config/entorno'
import { suscribirTema } from '@/compartido/tema/preferencia'
import { obtenerIconos, RELACION_PIXELES } from './iconos'
import { repintarIconos } from './repintarIconos'
import { FUENTE_ANOMALIAS, CAPA_ANOMALIAS, FUENTE_CON_GRUPOS, capaAnomalias, capaGrupos } from './capas'
import { escucharGrupos, repintarGrupos } from './eventosGrupos'
import { conGlifosPropios } from '../modelo/glifos'
import { conHolgura, limitesDelMapa } from '../modelo/limites'
import { prepararVia } from './viaEnMapa'

maplibregl.setWorkerUrl(new URL('maplibre-gl/dist/maplibre-gl-csp-worker.js', import.meta.url).toString())

/** Si el estilo del CDN no responde, el mapa sigue mostrando las anomalías sobre un fondo neutro (no se cae). */
const ESTILO_RESPALDO: StyleSpecification = {
  version: 8,
  sources: {},
  layers: [{ id: 'fondo', type: 'background', paint: { 'background-color': '#E8EEEF' } }],
}

const ATRIBUCION = '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'

export function useMapaBase(onSeleccionar: (id: string) => void) {
  const contenedor = useRef<HTMLDivElement>(null)
  const mapaRef = useRef<maplibregl.Map | null>(null)
  const [listo, setListo] = useState(false)
  const [respaldo, setRespaldo] = useState(false)
  // El mapa se crea una vez; el clic lee siempre la última función recibida, sin recrear el mapa
  const onSeleccionarRef = useRef(onSeleccionar)
  onSeleccionarRef.current = onSeleccionar
  useEffect(() => {
    if (!contenedor.current) return
    maplibregl.addProtocol('pmtiles', new Protocol().tile)
    const mapa = crearMapa(contenedor.current)
    vigilarCarga(mapa, () => setListo(true), () => setRespaldo(true))
    escucharClics(mapa, (id) => onSeleccionarRef.current(id))
    mapaRef.current = mapa
    return () => { mapa.remove(); maplibregl.removeProtocol('pmtiles') }
  }, [])
  useEffect(() => suscribirTema(() => { repintarIconos(mapaRef.current, obtenerIconos()); repintarGrupos(mapaRef.current) }), [])
  return { contenedor, mapaRef, listo, respaldo }
}

/**
 * El estilo del CDN se pide al crear el mapa (llega después, así que vigilarCarga alcanza a escucharlo). Sus letras
 * vienen de un sitio que la CSP bloquea: se piden al propio panel (glifos.ts).
 */
function crearMapa(contenedor: HTMLDivElement) {
  const mapa = new maplibregl.Map({ container: contenedor, center: [-75.2, -13.4], zoom: 7,
    attributionControl: { customAttribution: ATRIBUCION } })
  mapa.setStyle(entorno.urlEstiloMapa, { transformStyle: (_, siguiente) => conGlifosPropios(siguiente, location.origin) })
  limitarAlCorredor(mapa)
  prepararVia(mapa)
  return mapa
}

/**
 * Fuera del recorte del corredor solo hay fondo vacío: no se deja mover ni alejar mucho más allá de los límites del
 * archivo del mapa (ver `conHolgura`), y se abre mostrando el corredor entero en la parte que no tapan las tarjetas. Si no se pueden leer, el mapa queda libre (no se cae).
 */
function limitarAlCorredor(mapa: maplibregl.Map) {
  new PMTiles(entorno.urlPmtiles).getHeader()
    .then((cabecera) => {
      const limites = limitesDelMapa(cabecera)
      if (!limites) return
      mapa.setMaxBounds(conHolgura(limites)) // con holgura: la vía se puede sacar de debajo de las tarjetas
      mapa.fitBounds(limites, { animate: false })
    })
    .catch(() => undefined)
}

/**
 * Antes de cargar, un error es el estilo del CDN: se cambia al de respaldo una sola vez. Después, los errores de
 * una tesela no deben borrar el mapa: el resto sigue visible.
 */
function vigilarCarga(mapa: maplibregl.Map, alListo: () => void, alUsarRespaldo: () => void) {
  let cargado = false
  mapa.on('error', () => {
    if (cargado) return
    cargado = true
    alUsarRespaldo()
    mapa.setStyle(ESTILO_RESPALDO)
  })
  mapa.on('style.load', () => {
    cargado = true
    agregarCapaAnomalias(mapa)
    alListo()
    performance.mark('mapa-listo')
  })
}

/** Cambiar de estilo borra íconos y capas: se vuelven a agregar en cada carga, sin duplicar. */
function agregarCapaAnomalias(mapa: maplibregl.Map) {
  for (const { clave, datos } of obtenerIconos()) {
    if (!mapa.hasImage(clave)) mapa.addImage(clave, datos, { pixelRatio: RELACION_PIXELES })
  }
  if (mapa.getSource(FUENTE_ANOMALIAS)) return
  mapa.addSource(FUENTE_ANOMALIAS, { type: 'geojson', data: { type: 'FeatureCollection', features: [] }, ...FUENTE_CON_GRUPOS })
  mapa.addLayer(capaGrupos())
  mapa.addLayer(capaAnomalias(null))
}

function escucharClics(mapa: maplibregl.Map, alElegir: (id: string) => void) {
  mapa.on('click', CAPA_ANOMALIAS, (evento) => {
    const id = evento.features?.[0]?.properties?.id as string | undefined
    if (id) alElegir(id)
  })
  mapa.on('mouseenter', CAPA_ANOMALIAS, () => { mapa.getCanvas().style.cursor = 'pointer' })
  mapa.on('mouseleave', CAPA_ANOMALIAS, () => { mapa.getCanvas().style.cursor = '' })
  escucharGrupos(mapa)
}
