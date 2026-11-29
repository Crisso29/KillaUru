// Perfil de una cordillera del fondo de acceso: determinista (misma semilla, mismo dibujo) y dentro de su franja
import { describe, it, expect } from 'vitest'
import { alturaCrestaEn, alturasCordillera, trazoCordillera } from './relieve'

const CAPA = { semilla: 7, base: 400, amplitud: 120, aspereza: 0.6, ancho: 1600, puntos: 64 }

describe('alturasCordillera', () => {
  it('la misma semilla da el mismo perfil: el fondo no cambia entre visitas', () => {
    // Arrange y Act
    const primera = alturasCordillera(CAPA)
    const segunda = alturasCordillera(CAPA)

    // Assert
    expect(primera).toEqual(segunda)
  })

  it('otra semilla da otro perfil', () => {
    // Arrange y Act
    const una = alturasCordillera(CAPA)
    const otra = alturasCordillera({ ...CAPA, semilla: 8 })

    // Assert
    expect(una).not.toEqual(otra)
  })

  it('todas las cumbres quedan entre la base y la base menos la amplitud', () => {
    // Arrange y Act
    const alturas = alturasCordillera(CAPA)

    // Assert
    expect(alturas).toHaveLength(CAPA.puntos + 1)
    expect(Math.min(...alturas)).toBeGreaterThanOrEqual(CAPA.base - CAPA.amplitud)
    expect(Math.max(...alturas)).toBeLessThanOrEqual(CAPA.base)
  })

  it('usa toda la franja: la cumbre más alta toca el techo y el paso más bajo toca la base', () => {
    // Arrange y Act
    const alturas = alturasCordillera(CAPA)

    // Assert
    expect(Math.min(...alturas)).toBeCloseTo(CAPA.base - CAPA.amplitud, 5)
    expect(Math.max(...alturas)).toBeCloseTo(CAPA.base, 5)
  })

  it('más aspereza da crestas más quebradas (más cambio entre puntos vecinos)', () => {
    // Arrange
    const quiebre = (alturas: number[]) => alturas.slice(1).reduce((total, y, i) => total + Math.abs(y - alturas[i]!), 0)

    // Act
    const suave = quiebre(alturasCordillera({ ...CAPA, aspereza: 0.4 }))
    const aspera = quiebre(alturasCordillera({ ...CAPA, aspereza: 0.7 }))

    // Assert
    expect(aspera).toBeGreaterThan(suave)
  })
})

describe('trazoCordillera', () => {
  it('cierra el relieve por el borde inferior para poder rellenarlo', () => {
    // Arrange y Act
    const trazo = trazoCordillera(CAPA, 900)

    // Assert
    expect(trazo.startsWith('M0 ')).toBe(true)
    expect(trazo).toContain(`L${CAPA.ancho} 900`)
    expect(trazo.endsWith('L0 900Z')).toBe(true)
  })
})

describe('alturaCrestaEn', () => {
  it('sobre un punto del perfil devuelve su altura exacta', () => {
    // Arrange
    const alturas = alturasCordillera(CAPA)
    const tramo = CAPA.ancho / CAPA.puntos

    // Act
    const altura = alturaCrestaEn(CAPA, 10 * tramo)

    // Assert
    expect(altura).toBeCloseTo(alturas[10]!, 5)
  })

  it('entre dos puntos interpola en línea recta, como el trazo dibujado', () => {
    // Arrange
    const alturas = alturasCordillera(CAPA)
    const tramo = CAPA.ancho / CAPA.puntos

    // Act
    const altura = alturaCrestaEn(CAPA, 10.5 * tramo)

    // Assert
    expect(altura).toBeCloseTo((alturas[10]! + alturas[11]!) / 2, 5)
  })
})
