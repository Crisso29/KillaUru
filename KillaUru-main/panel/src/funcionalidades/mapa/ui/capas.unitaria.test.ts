// T110 — capas: las anomalías sueltas y los grupos no se dibujan dos veces (FR-056)
import { describe, it, expect } from 'vitest'
import { capaAnomalias, capaGrupos, FUENTE_CON_GRUPOS } from './capas'
import { ZOOM_DETALLE } from '../modelo/camara'

describe('capas del mapa', () => {
  it('la capa de anomalías deja fuera los grupos y la de grupos solo los dibuja a ellos', () => {
    // Arrange
    const esGrupo = ['has', 'point_count']

    // Act
    const sueltas = capaAnomalias(null)
    const grupos = capaGrupos()

    // Assert
    expect(sueltas.filter).toEqual(['!', esGrupo])
    expect(grupos.filter).toEqual(esGrupo)
  })

  it('el grupo toma el color de su anomalía más grave', () => {
    // Arrange
    const propiedades = FUENTE_CON_GRUPOS.clusterProperties as Record<string, unknown>

    // Act
    const severidad = propiedades.severidadMax

    // Assert
    expect(severidad).toEqual(['max', ['get', 'severidad']])
  })

  it('al volar a una anomalía ya no está dentro de un grupo', () => {
    // Arrange
    const zoomMaximoDeGrupos = FUENTE_CON_GRUPOS.clusterMaxZoom ?? Infinity

    // Act
    const separadas = ZOOM_DETALLE > zoomMaximoDeGrupos

    // Assert
    expect(separadas).toBe(true)
  })
})
