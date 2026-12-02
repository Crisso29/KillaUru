// Fondo vivo (2026-12-02): cuándo vale la pena volver a pintar el paisaje. Pintarlo traba la animación hasta 1,4 s,
// así que con el zoom solo se estira lo ya pintado y el otro tema se deja listo de antemano.
import { describe, it, expect } from 'vitest'
import { claveCapas, hayQueRepintar, otroModo } from './repintado'

const PINTADO = { ancho: 1366, alto: 768, dpr: 1 }

describe('hayQueRepintar', () => {
  it.each([
    ['zoom al 125 %', { ancho: 1093, alto: 615, dpr: 1.25 }],
    ['zoom al 150 %', { ancho: 911, alto: 512, dpr: 1.5 }],
    ['zoom al 67 %', { ancho: 2039, alto: 1147, dpr: 0.67 }],
    ['ventana más chica', { ancho: 900, alto: 506, dpr: 1 }],
    ['ventana un poco más grande', { ancho: 1600, alto: 900, dpr: 1 }],
  ])('con %s basta estirar lo pintado', (_caso, nueva) => {
    // Arrange: PINTADO

    // Act
    const repintar = hayQueRepintar(PINTADO, nueva)

    // Assert
    expect(repintar).toBe(false)
  })

  it('al pasar a un monitor mucho más grande sí repinta, para no verse borroso', () => {
    // Arrange
    const monitor = { ancho: 2560, alto: 1440, dpr: 1 }

    // Act
    const repintar = hayQueRepintar(PINTADO, monitor)

    // Assert
    expect(repintar).toBe(true)
  })
})

describe('otroModo', () => {
  it('de noche pasa a día y de día a noche', () => {
    // Arrange
    const modos = ['noche', 'dia'] as const

    // Act
    const otros = modos.map(otroModo)

    // Assert
    expect(otros).toEqual(['dia', 'noche'])
  })
})

describe('claveCapas', () => {
  it('distingue el tema y la medida en que se pintaron las capas', () => {
    // Arrange
    const otraMedida = { ...PINTADO, dpr: 2 }

    // Act
    const claves = new Set([claveCapas('noche', PINTADO), claveCapas('dia', PINTADO), claveCapas('noche', otraMedida)])

    // Assert
    expect(claves.size).toBe(3)
  })
})
