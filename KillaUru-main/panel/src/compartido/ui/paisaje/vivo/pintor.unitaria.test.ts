// Fondo vivo (2026-12-02): el encargado de pedidos le pide capas al ayudante (Web Worker) y une cada respuesta con su
// pedido. Con un ayudante falso se prueba el protocolo sin pintar nada.
import { describe, it, expect } from 'vitest'
import type { CapasPintadas } from './capas'
import { pintorEnAyudante, type Ayudante, type Pedido } from './pintor'

const MEDIDA = { ancho: 1366, alto: 768, dpr: 1 }

/** Ayudante de mentira: guarda los pedidos y deja que la prueba conteste o falle cuando quiera. */
function ayudanteFalso() {
  const pedidos: Pedido[] = [], oyentes: Record<string, (evento: { data?: unknown }) => void> = {}
  const ayudante: Ayudante = {
    postMessage: (pedido) => { pedidos.push(pedido) },
    addEventListener: (tipo, oyente) => { oyentes[tipo] = oyente as (evento: { data?: unknown }) => void },
    terminate: () => undefined,
  }
  const contestar = (id: number, capas: unknown) => oyentes['message']?.({ data: { id, capas } })
  const fallar = () => oyentes['error']?.({})
  return { ayudante, pedidos, contestar, fallar }
}

const capas = (modo: 'noche' | 'dia') => ({ modo }) as unknown as CapasPintadas

describe('pintorEnAyudante', () => {
  it('pide al ayudante el tema y la medida, y entrega las capas de su respuesta', async () => {
    // Arrange
    const falso = ayudanteFalso(), pintor = pintorEnAyudante(falso.ayudante)

    // Act
    const pedido = pintor.pintar('noche', MEDIDA)
    falso.contestar(falso.pedidos[0]!.id, capas('noche'))

    // Assert
    expect(falso.pedidos[0]).toMatchObject({ modo: 'noche', medida: MEDIDA })
    expect(await pedido).toEqual(capas('noche'))
    expect(pintor.aparte).toBe(true)
  })

  it('cada respuesta va a su pedido, aunque lleguen en otro orden', async () => {
    // Arrange
    const falso = ayudanteFalso(), pintor = pintorEnAyudante(falso.ayudante)
    const noche = pintor.pintar('noche', MEDIDA), dia = pintor.pintar('dia', MEDIDA)

    // Act
    falso.contestar(falso.pedidos[1]!.id, capas('dia'))
    falso.contestar(falso.pedidos[0]!.id, capas('noche'))

    // Assert
    expect(await noche).toEqual(capas('noche'))
    expect(await dia).toEqual(capas('dia'))
  })

  it('si el ayudante falla, los pedidos fallan para que se pinte en la página', async () => {
    // Arrange
    const falso = ayudanteFalso(), pintor = pintorEnAyudante(falso.ayudante)
    const pedido = pintor.pintar('noche', MEDIDA)

    // Act
    falso.fallar()

    // Assert
    await expect(pedido).rejects.toThrow('ayudante')
    await expect(pintor.pintar('dia', MEDIDA)).rejects.toThrow('ayudante')
  })
})
