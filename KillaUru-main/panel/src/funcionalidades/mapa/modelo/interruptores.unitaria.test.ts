// Interruptores de estado de la tarjeta de filtros (diseño 2026-12): encender, apagar y contar. Patrón AAA.
import { describe, it, expect } from 'vitest'
import type { AnomaliaFeature, EstadoAnomalia } from '@/api/dtos/002-mapa'
import { filtrosDefecto } from './filtros'
import { alternarEstado, contarPorEstado } from './interruptores'

function anomalia(estado: EstadoAnomalia): AnomaliaFeature {
  return {
    type: 'Feature', id: estado, geometry: { type: 'Point', coordinates: [-75, -13] },
    properties: { id: estado, kmVia: 10, tipo: 'Bache', severidad: 3, persistencia: 'Persistente', ultimaDeteccionUtc: '2026-12-01T10:00:00Z', venceUtc: null, estado },
  }
}

describe('alternarEstado', () => {
  it('enciende un estado apagado y lo deja en el orden de siempre', () => {
    // Arrange
    const filtros = filtrosDefecto()

    // Act
    const nuevos = alternarEstado(filtros, 'Expirada')

    // Assert
    expect(nuevos.estados).toEqual(['Activa', 'PendienteConfirmacion', 'Expirada'])
  })

  it('apaga un estado encendido sin tocar los demás filtros', () => {
    // Arrange
    const filtros = { ...filtrosDefecto(), periodo: '30d' as const }

    // Act
    const nuevos = alternarEstado(filtros, 'Activa')

    // Assert
    expect(nuevos.estados).toEqual(['PendienteConfirmacion'])
    expect(nuevos.periodo).toBe('30d')
  })
})

describe('contarPorEstado', () => {
  it('cuenta las anomalías visibles de cada estado', () => {
    // Arrange
    const visibles = [anomalia('Activa'), anomalia('Activa'), anomalia('PendienteConfirmacion')]

    // Act
    const cuenta = contarPorEstado(visibles)

    // Assert
    expect(cuenta).toEqual({ Activa: 2, PendienteConfirmacion: 1, Expirada: 0, Reparada: 0, Descartada: 0 })
  })
})
