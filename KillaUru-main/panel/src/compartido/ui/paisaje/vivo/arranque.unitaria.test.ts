// Fondo vivo (2026-12-02): si el equipo no llega a 40 cuadros por segundo, el motor apaga el viento y el grano. La
// primera vez que se dibujan las capas, la tarjeta gráfica las carga y un cuadro tarda hasta 2 s: ese primer segundo no
// cuenta, si no un equipo rápido pasaría por lento.
import { describe, it, expect } from 'vitest'
import { Medidor } from './arranque'

/** Anota `cuadros` cuadros de `segundos` cada uno y devuelve la última decisión del medidor. */
function anotar(medidor: Medidor, cuadros: number, segundos: number): boolean | null {
  let decision: boolean | null = null
  for (let cuadro = 0; cuadro < cuadros; cuadro++) decision = medidor.anotar(segundos) ?? decision
  return decision
}

describe('Medidor', () => {
  it('un equipo que llega a 60 cuadros por segundo conserva el viento y el grano', () => {
    // Arrange
    const medidor = new Medidor()

    // Act
    const ligero = anotar(medidor, 60 * 5, 1 / 60)

    // Assert
    expect(ligero).toBe(false)
  })

  it('un equipo a 30 cuadros por segundo pasa a la versión ligera', () => {
    // Arrange
    const medidor = new Medidor()

    // Act
    const ligero = anotar(medidor, 30 * 5, 1 / 30)

    // Assert
    expect(ligero).toBe(true)
  })

  it('el primer segundo no cuenta: una pausa de carga al aparecer no hace pasar por lento a un equipo rápido', () => {
    // Arrange
    const medidor = new Medidor()
    medidor.anotar(1.2)

    // Act
    const ligero = anotar(medidor, 60 * 5, 1 / 60)

    // Assert
    expect(ligero).toBe(false)
  })

  it('no decide antes de medir tres segundos', () => {
    // Arrange
    const medidor = new Medidor()

    // Act
    const decision = anotar(medidor, 60 * 3, 1 / 60)

    // Assert
    expect(decision).toBeNull()
  })
})
