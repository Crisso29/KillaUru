// Fondo vivo (2026-12-02): la primera vez que se dibujan las capas, la tarjeta gráfica las carga y un cuadro tarda hasta
// 1,5 s. Por eso los primeros cuadros se dibujan invisibles (tras la foto quieta) y la medición de «equipo lento»
// empieza recién cuando la animación ya se ve.
import { describe, it, expect, vi } from 'vitest'
import { Estreno, Medidor } from './arranque'

describe('Estreno', () => {
  it('muestra la animación recién después de dibujar los cuadros de calentamiento', () => {
    // Arrange
    const alMostrar = vi.fn(), estreno = new Estreno(3, alMostrar)

    // Act
    estreno.cuadroDibujado(); estreno.cuadroDibujado()
    const antes = alMostrar.mock.calls.length
    estreno.cuadroDibujado()

    // Assert
    expect(antes).toBe(0)
    expect(alMostrar).toHaveBeenCalledTimes(1)
    expect(estreno.visible).toBe(true)
  })

  it('avisa una sola vez aunque siga dibujando', () => {
    // Arrange
    const alMostrar = vi.fn(), estreno = new Estreno(1, alMostrar)

    // Act
    for (let cuadro = 0; cuadro < 5; cuadro++) estreno.cuadroDibujado()

    // Assert
    expect(alMostrar).toHaveBeenCalledTimes(1)
  })
})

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
