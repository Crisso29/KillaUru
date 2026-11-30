import { describe, it, expect } from 'vitest'
import type maplibregl from 'maplibre-gl'
import { descargarVia, prepararVia } from './viaEnMapa'
import type { DatosVia } from './capasVia'

// FR-021 · La vía se arma con el corredor del CDN: el manifiesto está junto al archivo del mapa y dice dónde está
// el corredor de la versión publicada; así un mapa nuevo trae su propia vía sin cambiar el panel (2026-11-30).

const PMTILES = 'https://cdn.killauru.app/mapa/corredor-pe28a.v1.pmtiles'

function pedirFalso(respuestas: Record<string, unknown>) {
  const pedidas: string[] = []
  const pedir = async (url: string) => {
    pedidas.push(url)
    if (!(url in respuestas)) return { ok: false, json: async () => ({}) }
    return { ok: true, json: async () => respuestas[url] }
  }
  return { pedir, pedidas }
}

describe('Descarga de la Vía Los Libertadores', () => {
  it('lee el manifiesto junto al mapa y arma la vía, el tramo demo y los km', async () => {
    // Arrange
    const { pedir, pedidas } = pedirFalso({
      'https://cdn.killauru.app/mapa/manifiesto.json': { archivos: [{ tipo: 'corredor', url: 'https://cdn.killauru.app/mapa/c.json' }] },
      'https://cdn.killauru.app/mapa/c.json': { vertices: [[-76, -13.6, 0], [-74.5, -13.3, 268.2], [-74.2, -13.1, 335]] },
    })

    // Act
    const datos = await descargarVia(PMTILES, pedir)

    // Assert
    expect(pedidas[0]).toBe('https://cdn.killauru.app/mapa/manifiesto.json')
    expect(datos?.via.geometry.coordinates).toHaveLength(3)
    expect(datos?.tramo.geometry.coordinates).toEqual([[-74.5, -13.3], [-74.2, -13.1]])
    expect(datos?.km.features[0]?.properties.km).toBe(0)
  })

  it('sin corredor en el manifiesto no hay vía', async () => {
    // Arrange
    const { pedir } = pedirFalso({ 'https://cdn.killauru.app/mapa/manifiesto.json': { archivos: [] } })

    // Act
    const datos = await descargarVia(PMTILES, pedir)

    // Assert
    expect(datos).toBeNull()
  })

  it('si el CDN no responde, no hay vía (el mapa sigue sin ella)', async () => {
    // Arrange
    const { pedir } = pedirFalso({})

    // Act
    const datos = await descargarVia(PMTILES, pedir)

    // Assert
    expect(datos).toBeNull()
  })
})

// FR-021 · En producción el estilo carga antes que el corredor, y MapLibre responde isStyleLoaded() = false mientras
// baja teselas: la vía no se dibujaba nunca. Basta que el estilo haya cargado una vez (2026-11-30).

const linea = { type: 'Feature' as const, properties: {}, geometry: { type: 'LineString' as const, coordinates: [] } }
const datosVia: DatosVia = { via: linea, tramo: linea, km: { type: 'FeatureCollection', features: [] } }

function mapaCargandoTeselas() {
  const oyentes: Array<() => void> = []
  const fuentes = new Set<string>()
  const mapa = {
    on: (_evento: string, oyente: () => void) => { oyentes.push(oyente) },
    isStyleLoaded: () => false,
    getStyle: () => ({ glyphs: 'https://panel/fuentes/{fontstack}/{range}.pbf' }),
    getSource: (id: string) => (fuentes.has(id) ? {} : undefined),
    addSource: (id: string) => { fuentes.add(id) },
    getLayer: () => undefined,
    addLayer: () => undefined,
  }
  return { comoMapa: mapa as unknown as maplibregl.Map, fuentes, cargarEstilo: () => oyentes.forEach((oyente) => oyente()) }
}

describe('Dibujo de la vía al llegar el corredor', () => {
  it('si el estilo ya cargó, la dibuja aunque aún bajen teselas', async () => {
    // Arrange
    const { comoMapa, fuentes, cargarEstilo } = mapaCargandoTeselas()
    let entregar: (datos: DatosVia) => void = () => undefined
    prepararVia(comoMapa, () => new Promise((resolver) => { entregar = resolver }))
    cargarEstilo()

    // Act
    entregar(datosVia)
    await Promise.resolve()

    // Assert
    expect(fuentes.size).toBe(3)
  })

  it('si el corredor llega antes que el estilo, la dibuja al cargar el estilo', async () => {
    // Arrange
    const { comoMapa, fuentes, cargarEstilo } = mapaCargandoTeselas()
    prepararVia(comoMapa, async () => datosVia)
    await Promise.resolve()

    // Act
    cargarEstilo()

    // Assert
    expect(fuentes.size).toBe(3)
  })
})
