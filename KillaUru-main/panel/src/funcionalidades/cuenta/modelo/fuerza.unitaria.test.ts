// Medidor de fuerza: orienta, no bloquea (el servidor solo exige 10–128, D13 / NIST SP 800-63B)
import { describe, it, expect } from 'vitest'
import { nivelFuerza } from './fuerza'

describe('nivelFuerza', () => {
  it.each([
    ['vacía', '', 0],
    ['menos de 10 aunque sea variada', 'Ab1!', 0],
    ['10 minúsculas', 'abcdefghij', 1],
    ['10 con mezcla y número', 'Abcdefghi1', 2],
    ['10 con mezcla, número y símbolo', 'Abcdefgh1!', 3],
    ['16 o más con mezcla, número y símbolo', 'Abcdefghijklm1!x', 4],
    ['frase larga de 20 minúsculas con espacios', 'la luna sobre la via', 3],
  ])('%s → nivel %i', (_caso, clave, nivel) => {
    // Arrange y Act
    const resultado = nivelFuerza(clave)

    // Assert
    expect(resultado).toBe(nivel)
  })

  it('más de 128 caracteres vuelve a 0: el servidor la rechazaría', () => {
    // Arrange
    const clave = 'Ab1!'.repeat(33)

    // Act
    const resultado = nivelFuerza(clave)

    // Assert
    expect(resultado).toBe(0)
  })
})
