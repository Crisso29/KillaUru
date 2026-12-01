// Fondo vivo del acceso (2026-11-30): la cámara, la niebla y el azar deben ser estables; si cambian, la carretera se
// corta, la luna queda detrás de la tarjeta o el paisaje sale distinto en cada visita
import { describe, it, expect } from 'vitest'
import { ajustarEscena, astro, conModo, esc, marco, niebla, proy } from './estado'
import { azar, fbm2p, mezcla, ruido2 } from './utilidades'

describe('cámara del fondo vivo', () => {
  it('lo muy lejano converge en el punto de fuga, a la derecha de la tarjeta', () => {
    // Arrange
    ajustarEscena(1000, 600, 1, 'noche')

    // Act
    const [x, y] = proy(0, 0, 1e9)

    // Assert
    expect(x).toBeCloseTo(790)
    expect(y).toBeCloseTo(360)
  })

  it('la niebla empieza en cero y nunca pasa de uno', () => {
    // Arrange
    const distancias = [0, 10, 100, 10000]

    // Act
    const valores = distancias.map(niebla)

    // Assert
    expect(valores[0]).toBe(0)
    valores.forEach((valor) => expect(valor).toBeLessThanOrEqual(1))
    expect(valores).toEqual([...valores].sort((aa, bb) => aa - bb))
  })

  it('la luna y el sol quedan a la izquierda, fuera de la tarjeta del centro', () => {
    // Arrange
    ajustarEscena(1440, 900, 1, 'noche')

    // Act
    const luna = astro(), sol = conModo('dia', astro)

    // Assert
    expect(luna.x + luna.radio).toBeLessThan(1440 * 0.35)
    expect(sol.x + sol.radio).toBeLessThan(1440 * 0.35)
  })

  it('el encuadre es siempre 16:9 y cubre la pantalla, igual que la foto quieta', () => {
    // Arrange
    const pantallas: [number, number][] = [[1920, 1080], [1440, 900], [2560, 1080]]

    // Act
    const marcos = pantallas.map(([ancho, alto]) => marco(ancho, alto))

    // Assert
    expect(marcos).toEqual([{ ancho: 1920, alto: 1080 }, { ancho: 1600, alto: 900 }, { ancho: 2560, alto: 1440 }])
  })

  it('pintar con otro modo devuelve la escena a su modo al terminar', () => {
    // Arrange
    ajustarEscena(800, 600, 1, 'noche')

    // Act
    const durante = conModo('dia', () => esc.modo)

    // Assert
    expect(durante).toBe('dia')
    expect(esc.modo).toBe('noche')
  })
})

describe('utilidades del fondo vivo', () => {
  it('la misma semilla da la misma secuencia: el paisaje sale igual en cada visita', () => {
    // Arrange
    const primero = azar(42), segundo = azar(42)

    // Act
    const aa = [primero(), primero(), primero()], bb = [segundo(), segundo(), segundo()]

    // Assert
    expect(aa).toEqual(bb)
    aa.forEach((valor) => { expect(valor).toBeGreaterThanOrEqual(0); expect(valor).toBeLessThan(1) })
  })

  it('mezcla a mitad de camino entre negro y blanco da gris', () => {
    // Arrange y Act
    const gris = mezcla('#000000', '#FFFFFF', 0.5).toLowerCase()

    // Assert
    expect(['#7f7f7f', '#808080']).toContain(gris)
  })

  it('la textura de niebla se repite sin costura: el borde derecho empata con el izquierdo', () => {
    // Arrange
    const rd = ruido2(7)

    // Act
    const izquierda = fbm2p(rd, 0, 1.3, 4, 8), derecha = fbm2p(rd, 8, 1.3, 4, 8)

    // Assert
    expect(derecha).toBeCloseTo(izquierda, 6)
  })
})
