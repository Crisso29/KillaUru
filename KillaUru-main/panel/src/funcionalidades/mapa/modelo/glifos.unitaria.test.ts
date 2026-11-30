import { describe, it, expect } from 'vitest'
import { conGlifosPropios } from './glifos'

// FR-021 · El estilo del CDN pide las letras a protomaps.github.io, que la CSP del panel bloquea; sin letras,
// MapLibre descarta las teselas enteras y el mapa queda vacío (visto en la demo, 2026-11-29). El panel las sirve.

describe('Letras del mapa servidas por el propio panel', () => {
  it('cambia el origen de las letras por el del panel', () => {
    // Arrange
    const estilo = { version: 8, glyphs: 'https://protomaps.github.io/basemaps-assets/fonts/{fontstack}/{range}.pbf' }

    // Act
    const resultado = conGlifosPropios(estilo, 'https://panel.killauru.app')

    // Assert
    expect(resultado.glyphs).toBe('https://panel.killauru.app/fuentes/{fontstack}/{range}.pbf')
  })

  it('no toca el resto del estilo', () => {
    // Arrange
    const estilo = { version: 8, glyphs: 'https://otro/{fontstack}/{range}.pbf', layers: [{ id: 'fondo' }] }

    // Act
    const resultado = conGlifosPropios(estilo, 'https://panel.killauru.app')

    // Assert
    expect(resultado.layers).toBe(estilo.layers)
    expect(resultado.version).toBe(8)
  })
})
