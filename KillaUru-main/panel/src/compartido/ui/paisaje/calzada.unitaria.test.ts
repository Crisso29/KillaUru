// Carretera en perspectiva: ancha cerca del observador y angosta al fondo del valle
import { describe, it, expect } from 'vitest'
import { bordesCalzada, muestrearCurva, type Punto } from './calzada'

const EJE: Punto[] = [[100, 900], [400, 700], [700, 560], [900, 480]]

describe('bordesCalzada', () => {
  it('devuelve un borde izquierdo y uno derecho por cada punto del eje', () => {
    // Arrange y Act
    const { izquierdo, derecho } = bordesCalzada(EJE, 120, 6)

    // Assert
    expect(izquierdo).toHaveLength(EJE.length)
    expect(derecho).toHaveLength(EJE.length)
  })

  it.each([
    [0, 120], // primer punto: ancho cercano
    [3, 6], // último punto: ancho lejano
  ])('en el punto %i el ancho es %i', (indice, ancho) => {
    // Arrange
    const { izquierdo, derecho } = bordesCalzada(EJE, 120, 6)

    // Act
    const [xi, yi] = izquierdo[indice]!
    const [xd, yd] = derecho[indice]!

    // Assert
    expect(Math.hypot(xd - xi, yd - yi)).toBeCloseTo(ancho, 5)
  })

  it('el eje queda en el centro exacto de la calzada', () => {
    // Arrange
    const { izquierdo, derecho } = bordesCalzada(EJE, 120, 6)

    // Act
    const [xi, yi] = izquierdo[1]!
    const [xd, yd] = derecho[1]!

    // Assert
    expect([(xi + xd) / 2, (yi + yd) / 2]).toEqual([expect.closeTo(400, 5), expect.closeTo(700, 5)])
  })
})

describe('muestrearCurva', () => {
  it('empieza y termina en los extremos de la curva y da tantos puntos como se pidan', () => {
    // Arrange
    const control: [Punto, Punto, Punto, Punto] = [[0, 900], [300, 600], [600, 800], [900, 400]]

    // Act
    const puntos = muestrearCurva(control, 9)

    // Assert
    expect(puntos).toHaveLength(9)
    expect(puntos[0]).toEqual([0, 900])
    expect(puntos[8]).toEqual([900, 400])
  })
})
