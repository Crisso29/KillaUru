// Titular del Resumen (diseño 2026-12): una frase con el hallazgo, solo con datos del contrato del mapa. Patrón AAA.
import { describe, it, expect } from 'vitest'
import type { AnomaliaFeature } from '@/api/dtos/002-mapa'
import { titularResumen } from './titular'

function anomalia(kmVia: number, severidad: 1 | 2 | 3 | 4 | 5, ultimaDeteccionUtc = '2026-12-01T10:00:00Z', estado: 'Activa' | 'Reparada' = 'Activa'): AnomaliaFeature {
  return {
    type: 'Feature', id: `id-${kmVia}`, geometry: { type: 'Point', coordinates: [-75, -13] },
    properties: { id: `id-${kmVia}`, kmVia, tipo: 'Bache', severidad, persistencia: 'Persistente', ultimaDeteccionUtc, venceUtc: null, estado },
  }
}

describe('titularResumen', () => {
  it('sin anomalías activas lo dice tal cual', () => {
    // Arrange y Act
    const titular = titularResumen([])

    // Assert
    expect(titular).toBe('No hay anomalías activas en el corredor.')
  })

  it('con una sola, en singular y con su km', () => {
    // Arrange y Act
    const titular = titularResumen([anomalia(112.43, 5)])

    // Assert
    expect(titular).toBe('Hay 1 anomalía activa. Está en el km 112,4.')
  })

  it('con varias, nombra la de mayor severidad', () => {
    // Arrange
    const activas = [anomalia(47, 3), anomalia(112.4, 5), anomalia(286, 4)]

    // Act
    const titular = titularResumen(activas)

    // Assert
    expect(titular).toBe('Hay 3 anomalías activas. La más grave está en el km 112,4.')
  })

  it('si empatan en severidad, gana la de detección más reciente', () => {
    // Arrange
    const activas = [anomalia(50, 4, '2026-11-30T10:00:00Z'), anomalia(203, 4, '2026-12-01T09:00:00Z')]

    // Act
    const titular = titularResumen(activas)

    // Assert
    expect(titular).toBe('Hay 2 anomalías activas. La más grave está en el km 203,0.')
  })

  it('no cuenta las que no están activas', () => {
    // Arrange
    const activas = [anomalia(10, 2), anomalia(20, 5, '2026-12-01T10:00:00Z', 'Reparada')]

    // Act
    const titular = titularResumen(activas)

    // Assert
    expect(titular).toBe('Hay 1 anomalía activa. Está en el km 10,0.')
  })
})
