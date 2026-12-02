// Pedido del autor 2026-12-02: «si pasa algo urgente, alguien debe ingresar rápido, no esperar sus adornitos». El
// paisaje animado (adorno) espera su turno: primero lo urgente, como el desafío anti-bot de Cloudflare. AAA.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { esperarTurno, pedirPrioridad } from './turno'

beforeEach(() => { vi.useFakeTimers() })
afterEach(() => { vi.useRealTimers() })

/** Cuántos milisegundos tardó en llegar el turno del paisaje. */
async function cuandoLlega(turno: Promise<void>, hasta = 10_000): Promise<number | null> {
  let llego: number | null = null
  void turno.then(() => { llego = Date.now() })
  const inicio = Date.now()
  for (let paso = 0; paso < hasta / 100 && llego === null; paso++) await vi.advanceTimersByTimeAsync(100)
  return llego === null ? null : llego - inicio
}

describe('Turno del paisaje', () => {
  it('si nada urgente está en marcha, el paisaje arranca enseguida', async () => {
    // Arrange y Act
    const espera = await cuandoLlega(esperarTurno())

    // Assert
    expect(espera).toBeLessThanOrEqual(100)
  })

  it('con el desafío anti-bot en marcha, espera a que termine', async () => {
    // Arrange
    const soltar = pedirPrioridad(), turno = esperarTurno()
    setTimeout(soltar, 1500)

    // Act
    const espera = await cuandoLlega(turno)

    // Assert
    expect(espera).toBeGreaterThanOrEqual(1500)
    expect(espera).toBeLessThan(1700)
  })

  it('si lo urgente nunca termina (sin internet), el paisaje arranca igual a los 5 s', async () => {
    // Arrange
    const soltar = pedirPrioridad()

    // Act
    const espera = await cuandoLlega(esperarTurno())

    // Assert
    expect(espera).toBeGreaterThanOrEqual(5000)
    expect(espera).toBeLessThan(5200)
    soltar() // para no dejar un pedido abierto a la prueba siguiente
  })

  it('soltar dos veces no adelanta el turno de otro pedido urgente', async () => {
    // Arrange
    const soltarUno = pedirPrioridad(), soltarOtro = pedirPrioridad(), turno = esperarTurno()
    soltarUno(); soltarUno()
    setTimeout(soltarOtro, 1000)

    // Act
    const espera = await cuandoLlega(turno)

    // Assert
    expect(espera).toBeGreaterThanOrEqual(1000)
  })
})
