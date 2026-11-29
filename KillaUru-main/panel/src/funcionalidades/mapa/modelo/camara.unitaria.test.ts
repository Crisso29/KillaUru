// T109 — a dónde va la cámara al elegir una anomalía (FR-055)
import { describe, it, expect } from 'vitest'
import { camaraHacia, coordenadasDe, ZOOM_DETALLE } from './camara'

const punto = (id: string, lon: number, lat: number) => ({
  type: 'Feature' as const,
  geometry: { type: 'Point' as const, coordinates: [lon, lat] },
  properties: { id },
})

describe('coordenadasDe', () => {
  it('devuelve el punto de la anomalía pedida', () => {
    // Arrange
    const features = [punto('a', -74.1, -13.1), punto('b', -74.2, -13.2)]

    // Act
    const coordenadas = coordenadasDe(features, 'b')

    // Assert
    expect(coordenadas).toEqual([-74.2, -13.2])
  })

  it('sin la anomalía en los datos (p. ej. filtrada) no hay a dónde ir', () => {
    // Arrange
    const features = [punto('a', -74.1, -13.1)]

    // Act
    const coordenadas = coordenadasDe(features, 'zzz')

    // Assert
    expect(coordenadas).toBeNull()
  })
})

describe('camaraHacia', () => {
  it('acerca hasta ver la calle si se estaba lejos', () => {
    // Arrange
    const zoomActual = 8

    // Act
    const camara = camaraHacia([-74.1, -13.1], zoomActual)

    // Assert
    expect(camara).toEqual({ center: [-74.1, -13.1], zoom: ZOOM_DETALLE })
  })

  it('si ya se estaba más cerca, no aleja', () => {
    // Arrange
    const zoomActual = ZOOM_DETALLE + 2

    // Act
    const camara = camaraHacia([-74.1, -13.1], zoomActual)

    // Assert
    expect(camara.zoom).toBe(ZOOM_DETALLE + 2)
  })
})
