// Perfil del corredor: altitud por km, punto más alto y geometría del gráfico del Resumen (FR-019)
import { describe, it, expect } from 'vitest'
import { altitudEnKm, puntoMasAlto, escalaPerfil } from './perfil'

const PERFIL = [[0, 100], [10, 1100], [20, 600]] as const

describe('altitudEnKm', () => {
  it.each([
    [0, 100],
    [5, 600], // a mitad de camino entre 100 y 1100
    [10, 1100],
    [15, 850],
    [20, 600],
  ])('en el km %d la vía está a %d m', (km, metros) => {
    // Arrange: PERFIL

    // Act
    const altitud = altitudEnKm(km, PERFIL)

    // Assert
    expect(altitud).toBe(metros)
  })

  it('fuera del perfil usa el extremo más cercano', () => {
    // Arrange: PERFIL

    // Act
    const antes = altitudEnKm(-3, PERFIL), despues = altitudEnKm(25, PERFIL)

    // Assert
    expect([antes, despues]).toEqual([100, 600])
  })
})

describe('puntoMasAlto', () => {
  it('devuelve el km y los metros de la cima', () => {
    // Arrange: PERFIL

    // Act
    const cima = puntoMasAlto(PERFIL)

    // Assert
    expect(cima).toEqual({ km: 10, metros: 1100 })
  })
})

describe('escalaPerfil', () => {
  it('pone el inicio a la izquierda, el fin a la derecha y la cima arriba', () => {
    // Arrange
    const lienzo = { ancho: 200, alto: 100 }

    // Act
    const escala = escalaPerfil(PERFIL, lienzo)

    // Assert
    expect(escala.x(0)).toBe(0)
    expect(escala.x(20)).toBe(200)
    expect(escala.y(0)).toBe(100)
    expect(escala.y(1100)).toBeLessThan(escala.y(600))
  })

  it('el techo del eje es el próximo millar sobre la cima y hay una guía por cada mil metros debajo de él', () => {
    // Arrange
    const lienzo = { ancho: 200, alto: 100 }

    // Act
    const { techo, guias } = escalaPerfil(PERFIL, lienzo)

    // Assert
    expect(techo).toBe(2000)
    expect(guias).toEqual([1000]) // el techo queda libre para el rótulo de la cima
  })

  it('el área cierra sobre la base para poder pintarse', () => {
    // Arrange
    const lienzo = { ancho: 200, alto: 100 }

    // Act
    const { linea, area } = escalaPerfil(PERFIL, lienzo)

    // Assert
    expect(linea).toBe('M0.0 95.0 L100.0 45.0 L200.0 70.0')
    expect(area).toBe(`${linea} L200.0 100.0 L0.0 100.0 Z`)
  })
})
