import { describe, it, expect } from 'vitest'
import { conHolgura, limitesDelMapa } from './limites'

// FR-021 · El mapa base es un recorte del corredor (Pisco–Ayacucho). Fuera del recorte solo se ve el fondo vacío:
// el panel no deja mover ni alejar más allá de los límites que trae el propio archivo del mapa (2026-11-30).

const corredor = { minLon: -76.2051416, minLat: -13.7781147, maxLon: -74.1648318, maxLat: -13.0896815 }

describe('Límites del mapa del corredor', () => {
  it('toma los límites del archivo del mapa: suroeste y noreste', () => {
    // Arrange y Act
    const limites = limitesDelMapa(corredor)

    // Assert
    expect(limites).toEqual([[-76.2051416, -13.7781147], [-74.1648318, -13.0896815]])
  })

  it('sin límites válidos en el archivo no restringe el mapa', () => {
    // Arrange
    const sinLimites = { minLon: 0, minLat: 0, maxLon: 0, maxLat: 0 }

    // Act
    const limites = limitesDelMapa(sinLimites)

    // Assert
    expect(limites).toBeNull()
  })
})

describe('Holgura en los bordes del corredor', () => {
  it('deja mover medio corredor más allá de cada extremo, para sacar la vía de debajo de las tarjetas', () => {
    // Arrange
    const limites = limitesDelMapa({ minLon: -76, minLat: -14, maxLon: -74, maxLat: -13 })!

    // Act
    const [[oeste, sur], [este, norte]] = conHolgura(limites)

    // Assert — 2° de ancho: 1° más a cada lado; 1° de alto: 0,25° más arriba y abajo
    expect([oeste, este]).toEqual([-77, -73])
    expect([sur, norte]).toEqual([-14.25, -12.75])
  })
})
