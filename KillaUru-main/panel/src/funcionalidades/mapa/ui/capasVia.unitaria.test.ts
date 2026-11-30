import { describe, it, expect } from 'vitest'
import type maplibregl from 'maplibre-gl'
import { agregarVia, type DatosVia } from './capasVia'
import { CAPA_GRUPOS } from './capas'

// FR-021 · La vía se dibuja debajo de las anomalías; volver a cargar el estilo no la duplica; sin letras en el estilo
// (el de respaldo) se dibuja sin las etiquetas de km, porque MapLibre no acepta texto sin `glyphs` (2026-11-30).

const vacia = { type: 'FeatureCollection' as const, features: [] }
const linea = { type: 'Feature' as const, properties: {}, geometry: { type: 'LineString' as const, coordinates: [] } }
const datos: DatosVia = { via: linea, tramo: linea, km: vacia }

function mapaFalso({ glyphs, conGrupos }: { glyphs?: string; conGrupos: boolean }) {
  const fuentes = new Set<string>()
  const capas: Array<{ id: string; antesDe?: string }> = conGrupos ? [{ id: CAPA_GRUPOS }] : []
  const mapa = {
    getStyle: () => ({ glyphs }),
    getSource: (id: string) => (fuentes.has(id) ? {} : undefined),
    addSource: (id: string) => { fuentes.add(id) },
    getLayer: (id: string) => capas.find((capa) => capa.id === id),
    addLayer: ({ id }: { id: string }, antesDe?: string) => { capas.push({ id, antesDe }) },
  }
  return { comoMapa: mapa as unknown as maplibregl.Map, fuentes, capas }
}

describe('Capas de la Vía Los Libertadores', () => {
  it('agrega la vía, el tramo demo y los km debajo de las anomalías', () => {
    // Arrange
    const { comoMapa, fuentes, capas } = mapaFalso({ glyphs: 'https://panel/fuentes/{fontstack}/{range}.pbf', conGrupos: true })

    // Act
    agregarVia(comoMapa, datos)

    // Assert
    expect(fuentes.size).toBe(3)
    const nuevas = capas.filter((capa) => capa.id !== CAPA_GRUPOS)
    expect(nuevas.length).toBeGreaterThanOrEqual(5)
    expect(nuevas.every((capa) => capa.antesDe === CAPA_GRUPOS)).toBe(true)
  })

  it('volver a cargar el estilo no duplica fuentes ni capas', () => {
    // Arrange
    const { comoMapa, capas } = mapaFalso({ glyphs: 'x', conGrupos: false })
    agregarVia(comoMapa, datos)
    const antes = capas.length

    // Act
    agregarVia(comoMapa, datos)

    // Assert
    expect(capas.length).toBe(antes)
  })

  it('sin letras en el estilo dibuja la vía sin las etiquetas de km', () => {
    // Arrange
    const { comoMapa, capas } = mapaFalso({ conGrupos: false })

    // Act
    agregarVia(comoMapa, datos)

    // Assert
    expect(capas.some((capa) => capa.id.includes('texto'))).toBe(false)
    expect(capas.some((capa) => capa.id === 'via-linea')).toBe(true)
  })
})
