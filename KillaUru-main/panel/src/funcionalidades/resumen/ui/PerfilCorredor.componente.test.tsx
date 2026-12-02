// Perfil del corredor (diseño 2026-12): altitud real de la vía con las anomalías activas encima (FR-019)
import { describe, it, expect } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { PerfilCorredor } from './PerfilCorredor'
import type { AnomaliaFeature } from '@/api/dtos/002-mapa'

function anomalia(kmVia: number, severidad: 1 | 2 | 3 | 4 | 5): AnomaliaFeature {
  return {
    type: 'Feature', id: `a-${kmVia}`,
    geometry: { type: 'Point', coordinates: [-75, -14] },
    properties: {
      id: `a-${kmVia}`, kmVia, tipo: 'Bache', severidad, persistencia: 'media',
      ultimaDeteccionUtc: '2026-11-01T00:00:00Z', venceUtc: null, estado: 'Activa',
    },
  }
}

describe('PerfilCorredor', () => {
  it('sin anomalías igual dibuja la vía, su punto más alto y los pueblos de los extremos', () => {
    // Arrange
    const anomalias: AnomaliaFeature[] = []

    // Act
    render(<PerfilCorredor anomalias={anomalias} />)

    // Assert
    expect(screen.getByText(/el punto más alto/)).toHaveTextContent('4 729 m, el punto más alto (km 234)')
    expect(screen.getByText('Pisco')).toBeInTheDocument()
    expect(screen.getByText('Ayacucho')).toBeInTheDocument()
    expect(screen.getByText('No hay anomalías activas en el corredor.')).toBeInTheDocument()
  })

  it('marca cada anomalía con su km y el lector de pantalla recibe la altitud y la severidad', () => {
    // Arrange
    const anomalias = [anomalia(287.4, 4), anomalia(47.2, 3)]

    // Act
    render(<PerfilCorredor anomalias={anomalias} />)

    // Assert
    const tabla = screen.getByRole('table', { name: 'Anomalías activas a lo largo del corredor' })
    const filas = within(tabla).getAllByRole('row').slice(1).map((fila) => fila.textContent)
    expect(filas).toEqual([expect.stringMatching(/^km 47,2.*m.*Moderada$/), expect.stringMatching(/^km 287,4.*m.*Alta$/)])
    expect(screen.queryByText('No hay anomalías activas en el corredor.')).not.toBeInTheDocument()
  })

  it('cita de dónde sale la altitud, para no presentarla como dato propio', () => {
    // Arrange
    const anomalias: AnomaliaFeature[] = []

    // Act
    render(<PerfilCorredor anomalias={anomalias} />)

    // Assert
    expect(screen.getByText(/SRTM 90 m/)).toBeInTheDocument()
  })
})
