// Titular de Moderación (diseño 2026-12): una frase que dice por dónde empezar, con datos de las dos listas. Patrón AAA.
import { describe, it, expect } from 'vitest'
import type { ElementoPendiente, ElementoPorRevisar } from '@/api/dtos/003-anomalias'
import { titularModeracion } from './titular'

function porRevisar(kmVia: number, vehiculos7d: number, ultimaDeteccionUtc = '2026-12-01T10:00:00Z'): ElementoPorRevisar {
  return { id: `r-${kmVia}`, tipo: 'Bache', kmVia, severidadMostrada: 3, vehiculos7d, reportes: 9, ultimaDeteccionUtc }
}

function pendiente(kmVia: number): ElementoPendiente {
  return { id: `p-${kmVia}`, tipo: 'Bache', kmVia, severidadMostrada: 2, reportes: 1, primerReporteUtc: '2026-12-01T10:00:00Z', venceUtc: '2026-12-04T10:00:00Z' }
}

describe('titularModeracion', () => {
  it('sin nada en las dos listas lo dice tal cual', () => {
    // Arrange y Act
    const titular = titularModeracion([], [])

    // Assert
    expect(titular).toBe('No hay decisiones pendientes en el corredor.')
  })

  it('con varios por revisar, empieza por el que más vehículos reportaron', () => {
    // Arrange
    const lista = [porRevisar(96.2, 3), porRevisar(323.4, 4)]

    // Act
    const titular = titularModeracion(lista, [])

    // Assert
    expect(titular).toBe('2 puntos descartados siguen recibiendo reportes. Empieza por el km 323,4: lo reportaron 4 vehículos en 7 días.')
  })

  it('con uno solo, en singular', () => {
    // Arrange y Act
    const titular = titularModeracion([porRevisar(290.5, 5)], [pendiente(275.3)])

    // Assert
    expect(titular).toBe('1 punto descartado sigue recibiendo reportes. Está en el km 290,5: lo reportaron 5 vehículos en 7 días.')
  })

  it('a igual cantidad de vehículos, gana el reporte más reciente', () => {
    // Arrange
    const lista = [porRevisar(280, 4, '2026-11-30T10:00:00Z'), porRevisar(300, 4, '2026-12-01T10:00:00Z')]

    // Act
    const titular = titularModeracion(lista, [])

    // Assert
    expect(titular).toContain('Empieza por el km 300,0')
  })

  it('sin descartados por revisar, cuenta las que esperan confirmación', () => {
    // Arrange y Act
    const varias = titularModeracion([], [pendiente(275.3), pendiente(320.1)])
    const una = titularModeracion([], [pendiente(275.3)])

    // Assert
    expect(varias).toBe('Nada por revisar. 2 anomalías esperan que un 2.º vehículo las confirme.')
    expect(una).toBe('Nada por revisar. 1 anomalía espera que un 2.º vehículo la confirme.')
  })
})
