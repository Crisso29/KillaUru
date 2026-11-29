// T109, T110 — mover la cámara: volar a la anomalía elegida y abrir un grupo (FR-055, FR-056)
import { describe, it, expect, vi } from 'vitest'
import { volarAAnomalia, abrirGrupo, type MapaQueSeMueve } from './movimientos'
import { ZOOM_DETALLE } from '../modelo/camara'

function mapaFalso(zoom = 8): MapaQueSeMueve & { flyTo: ReturnType<typeof vi.fn>; easeTo: ReturnType<typeof vi.fn> } {
  return { getZoom: () => zoom, flyTo: vi.fn(), easeTo: vi.fn() }
}

const features = [{
  type: 'Feature' as const,
  geometry: { type: 'Point' as const, coordinates: [-74.2, -13.2] },
  properties: { id: 'b' },
}]

describe('volarAAnomalia', () => {
  it('vuela hasta la anomalía elegida y acerca hasta verla suelta', () => {
    // Arrange
    const mapa = mapaFalso()

    // Act
    const voló = volarAAnomalia(mapa, features, 'b')

    // Assert — `essential: false`: si el usuario pidió menos movimiento, MapLibre salta sin animar
    expect(voló).toBe(true)
    expect(mapa.flyTo).toHaveBeenCalledWith({ center: [-74.2, -13.2], zoom: ZOOM_DETALLE, essential: false })
  })

  it('si la anomalía no está en el mapa no mueve nada', () => {
    // Arrange
    const mapa = mapaFalso()

    // Act
    const voló = volarAAnomalia(mapa, features, 'no-esta')

    // Assert
    expect(voló).toBe(false)
    expect(mapa.flyTo).not.toHaveBeenCalled()
  })
})

describe('abrirGrupo', () => {
  it('acerca al zoom en que el grupo se separa, centrado en él', async () => {
    // Arrange
    const mapa = mapaFalso()
    const fuente = { getClusterExpansionZoom: vi.fn().mockResolvedValue(12) }

    // Act
    await abrirGrupo(mapa, fuente, 7, [-74.0, -13.0])

    // Assert
    expect(fuente.getClusterExpansionZoom).toHaveBeenCalledWith(7)
    expect(mapa.easeTo).toHaveBeenCalledWith({ center: [-74.0, -13.0], zoom: 12 })
  })
})
