// Diseño 2026-12: filtros, leyenda y panel flotan encima del mapa. El mapa tiene que saber cuánto tapa cada tarjeta y
// desde qué borde, para encuadrar y centrar solo en la parte libre (si no, el inicio y el final de la vía quedan
// debajo de las tarjetas). AAA.
import { describe, it, expect } from 'vitest'
import { margenesTapados } from './margenes'

const MAPA = { ancho: 1120, alto: 674 }
const FILTROS = { left: 16, top: 16, right: 312, bottom: 350 }
const PANEL = { left: 716, top: 16, right: 1096, bottom: 622 }
const LEYENDA = { left: 16, top: 562, right: 452, bottom: 622 }

describe('margenesTapados', () => {
  it('sin tarjetas el mapa queda libre', () => {
    // Arrange y Act
    const margenes = margenesTapados(MAPA, [])

    // Assert
    expect(margenes).toEqual({ top: 0, right: 0, bottom: 0, left: 0 })
  })

  it('el panel alto de la derecha tapa desde el borde derecho, no desde arriba', () => {
    // Arrange y Act
    const margenes = margenesTapados(MAPA, [PANEL])

    // Assert
    expect(margenes).toEqual({ top: 0, right: 1120 - 716, bottom: 0, left: 0 })
  })

  it('con las tres tarjetas: filtros a la izquierda, leyenda abajo y panel a la derecha', () => {
    // Arrange y Act
    const margenes = margenesTapados(MAPA, [FILTROS, PANEL, LEYENDA])

    // Assert
    expect(margenes).toEqual({ top: 0, right: 404, bottom: 674 - 562, left: 312 })
  })

  it('si las tarjetas tapan casi todo, deja al menos un tercio libre en cada sentido', () => {
    // Arrange — ventana angosta: filtros y panel se juntan
    const angosto = { ancho: 700, alto: 674 }

    // Act
    const margenes = margenesTapados(angosto, [FILTROS, { ...PANEL, left: 300, right: 684 }])

    // Assert
    expect(Math.round(margenes.left + margenes.right)).toBeLessThanOrEqual(Math.round(700 * (2 / 3)))
  })
})
