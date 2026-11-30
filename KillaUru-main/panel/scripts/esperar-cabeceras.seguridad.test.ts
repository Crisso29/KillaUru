import { describe, it, expect } from 'vitest'
import { CABECERAS_REQUERIDAS, cabecerasFaltantes } from './esperar-cabeceras.mjs'

// FR-011 · Tras subir el panel, Cloudflare tarda unos segundos en servir la versión nueva: la revisión
// reintenta antes de declarar que faltan cabeceras (falso rojo visto en Panel Deploy el 2026-11-29).

const completas = () => new Headers(CABECERAS_REQUERIDAS.map((nombre: string) => [nombre, 'x']))
const sinCabeceras = () => new Headers()

function consultasEnOrden(respuestas: Array<() => Headers>) {
  let veces = 0
  const consultar = async () => respuestas[Math.min(veces++, respuestas.length - 1)]!()
  return { consultar, veces: () => veces }
}

describe('Espera de cabeceras de seguridad del panel publicado', () => {
  it('no espera si la versión nueva ya responde con todas', async () => {
    // Arrange
    const pausas: number[] = []
    const { consultar } = consultasEnOrden([completas])

    // Act
    const faltan = await cabecerasFaltantes({ consultar, esperar: async (ms: number) => { pausas.push(ms) } })

    // Assert
    expect(faltan).toEqual([])
    expect(pausas).toEqual([])
  })

  it('reintenta mientras se ve la versión anterior y aprueba cuando llega la nueva', async () => {
    // Arrange
    const pausas: number[] = []
    const { consultar, veces } = consultasEnOrden([sinCabeceras, sinCabeceras, completas])

    // Act
    const faltan = await cabecerasFaltantes({ consultar, esperar: async (ms: number) => { pausas.push(ms) }, pausaMs: 5000 })

    // Assert
    expect(faltan).toEqual([])
    expect(veces()).toBe(3)
    expect(pausas).toEqual([5000, 5000])
  })

  it('tras el último intento informa las que siguen faltando', async () => {
    // Arrange
    const { consultar, veces } = consultasEnOrden([sinCabeceras])

    // Act
    const faltan = await cabecerasFaltantes({ consultar, esperar: async () => {}, intentos: 4 })

    // Assert
    expect(faltan).toEqual(CABECERAS_REQUERIDAS)
    expect(veces()).toBe(4)
  })
})
