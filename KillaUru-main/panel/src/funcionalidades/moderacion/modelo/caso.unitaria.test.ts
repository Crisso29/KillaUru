// Línea corta de cada caso en la cola de Moderación (diseño 2026-12, `.caso`). Patrón AAA.
import { describe, it, expect } from 'vitest'
import { lineaPendiente, lineaPorRevisar } from './caso'

const AHORA = new Date('2026-12-01T15:00:00Z')

describe('lineaPorRevisar', () => {
  it('dice cuántos vehículos lo reportaron y cuándo fue el último', () => {
    // Arrange y Act
    const linea = lineaPorRevisar({ vehiculos7d: 4, ultimaDeteccionUtc: '2026-12-01T12:00:00Z' }, AHORA)

    // Assert
    expect(linea).toBe('4 vehículos · hace 3 h')
  })

  it('un solo vehículo va en singular', () => {
    // Arrange y Act
    const linea = lineaPorRevisar({ vehiculos7d: 1, ultimaDeteccionUtc: '2026-12-01T12:00:00Z' }, AHORA)

    // Assert
    expect(linea).toMatch(/^1 vehículo ·/)
  })
})

describe('lineaPendiente', () => {
  it('dice cuántos reportes tiene y cuándo vence (en UTC)', () => {
    // Arrange y Act
    const linea = lineaPendiente({ reportes: 1, venceUtc: '2026-12-04T10:00:00Z' })

    // Assert
    expect(linea).toMatch(/^1 reporte · vence 4 dic/)
  })

  it('varios reportes van en plural', () => {
    // Arrange y Act
    const linea = lineaPendiente({ reportes: 3, venceUtc: '2026-12-04T10:00:00Z' })

    // Assert
    expect(linea).toMatch(/^3 reportes ·/)
  })
})
