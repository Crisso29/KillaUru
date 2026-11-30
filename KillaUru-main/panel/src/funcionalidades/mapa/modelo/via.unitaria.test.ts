import { describe, it, expect } from 'vitest'
import { marcasDeKm, trazoDeLaVia, trazoDelTramo, urlDelCorredor, type Vertice } from './via'

// FR-021 · La Vía Los Libertadores (PE-28A) se dibuja sobre el mapa base con su tramo demo y marcas de km, a partir
// del corredor que publica el CDN (vértices [lon, lat, km]) (2026-11-30).

/** Vía de prueba: un vértice cada medio kilómetro, del km 0 al 335,07 (como el corredor real, ~50 m entre vértices). */
const viaDensa: Vertice[] = [...Array.from({ length: 671 }, (_, i): Vertice => [-76 + i * 0.003, -13.6 + i * 0.0006, i * 0.5]),
  [-73.98, -13.19, 335.07]]

const viaCorta: Vertice[] = [[-76.16, -13.68, 0], [-74.5, -13.3, 268.1], [-74.21, -13.15, 335.07]]

describe('Vía Los Libertadores sobre el mapa', () => {
  it('el trazo une todos los vértices en orden, solo con lon y lat', () => {
    // Arrange y Act
    const trazo = trazoDeLaVia(viaCorta)

    // Assert
    expect(trazo.geometry.type).toBe('LineString')
    expect(trazo.geometry.coordinates).toEqual([[-76.16, -13.68], [-74.5, -13.3], [-74.21, -13.15]])
  })

  it('el tramo demo toma solo los vértices entre sus kilómetros', () => {
    // Arrange y Act
    const tramo = trazoDelTramo(viaCorta, { desde: 268, hasta: 335.073 })

    // Assert
    expect(tramo.geometry.coordinates).toEqual([[-74.5, -13.3], [-74.21, -13.15]])
  })

  it('pone una marca cada 10 km, desde el km 0 hasta el último de la vía', () => {
    // Arrange y Act
    const km = marcasDeKm(viaDensa, 10).features.map((marca) => marca.properties.km)

    // Assert
    expect(km).toHaveLength(34)
    expect(km[0]).toBe(0)
    expect(km.at(-1)).toBe(330)
  })

  it('cada marca va en el vértice de su kilómetro, con su etiqueta', () => {
    // Arrange y Act
    const marca = marcasDeKm(viaDensa, 10).features.find((marca) => marca.properties.km === 50)!

    // Assert
    expect(marca.geometry.coordinates).toEqual(viaDensa[100]!.slice(0, 2))
    expect(marca.properties.etiqueta).toBe('km 50')
  })

  it('los múltiplos de 50 son principales: se ven desde más lejos', () => {
    // Arrange y Act
    const principales = marcasDeKm(viaDensa, 10).features.filter((marca) => marca.properties.principal).map((marca) => marca.properties.km)

    // Assert
    expect(principales).toEqual([0, 50, 100, 150, 200, 250, 300])
  })

  it('sin un vértice a menos de 1 km del kilómetro redondo, no inventa la marca', () => {
    // Arrange y Act
    const km = marcasDeKm(viaCorta, 10).features.map((marca) => marca.properties.km)

    // Assert: entre el km 0 y el 268,1 no hay vértices; el 270 tampoco tiene uno cerca
    expect(km).toEqual([0])
  })

  it('encuentra el corredor en el manifiesto del CDN', () => {
    // Arrange
    const manifiesto = { archivos: [
      { tipo: 'pmtiles', url: 'https://cdn.x/mapa/a.pmtiles' },
      { tipo: 'corredor', url: 'https://cdn.x/mapa/corredor_pe28a.v1.json' },
    ] }

    // Act
    const url = urlDelCorredor(manifiesto)

    // Assert
    expect(url).toBe('https://cdn.x/mapa/corredor_pe28a.v1.json')
  })

  it('sin corredor en el manifiesto no hay vía que dibujar', () => {
    // Arrange y Act
    const url = urlDelCorredor({ archivos: [] })

    // Assert
    expect(url).toBeNull()
  })
})
