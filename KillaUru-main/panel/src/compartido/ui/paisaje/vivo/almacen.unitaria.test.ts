// Fondo vivo (2026-12-02): el almacén guarda las capas por tema y medida, no pide dos veces lo mismo y, si el ayudante
// falla, sigue pintando en la página. Con un pintor falso no se pinta nada de verdad.
import { describe, it, expect, vi } from 'vitest'
import { AlmacenCapas } from './almacen'
import type { CapasPintadas } from './capas'
import type { Pintor } from './pintor'

const MEDIDA = { ancho: 1366, alto: 768, dpr: 1 }
const ctx = { createPattern: () => ({}) } as unknown as CanvasRenderingContext2D
const pintadas = (modo: 'noche' | 'dia') => ({ modo, texturasGrano: [{}] }) as unknown as CapasPintadas

function pintorFalso(aparte: boolean, pintar: Pintor['pintar'] = async (modo) => pintadas(modo)): Pintor {
  return { aparte, pintar: vi.fn(pintar), cerrar: vi.fn() }
}

describe('AlmacenCapas', () => {
  it('pide al pintor una sola vez, aunque se pida dos veces mientras pinta', async () => {
    // Arrange
    const pintor = pintorFalso(true), almacen = new AlmacenCapas(pintor, ctx)

    // Act
    const [una, otra] = await Promise.all([almacen.obtener('noche', MEDIDA), almacen.obtener('noche', MEDIDA)])

    // Assert
    expect(pintor.pintar).toHaveBeenCalledTimes(1)
    expect(una).toBe(otra)
    expect(almacen.guardadas('noche', MEDIDA)).toBe(una)
  })

  it('arma el grano como patrón para dibujarlo cada cuadro', async () => {
    // Arrange
    const almacen = new AlmacenCapas(pintorFalso(true), ctx)

    // Act
    const capas = await almacen.obtener('dia', MEDIDA)

    // Assert
    expect(capas?.granos).toHaveLength(1)
    expect(capas).not.toHaveProperty('texturasGrano')
  })

  it('si el ayudante falla, pinta en la página y sigue así', async () => {
    // Arrange
    const roto = pintorFalso(true, () => Promise.reject(new Error('ayudante caído'))), pagina = pintorFalso(false)
    const almacen = new AlmacenCapas(roto, ctx, () => pagina)

    // Act
    const capas = await almacen.obtener('noche', MEDIDA)

    // Assert
    expect(capas?.modo).toBe('noche')
    expect(pagina.pintar).toHaveBeenCalledTimes(1)
    expect(almacen.aparte).toBe(false)
  })

  it('tras vaciarse (la pantalla creció), no guarda lo que llegue de un pedido anterior', async () => {
    // Arrange
    let soltar: () => void = () => undefined
    const lento = pintorFalso(true, (modo) => new Promise((listo) => { soltar = () => listo(pintadas(modo)) }))
    const almacen = new AlmacenCapas(lento, ctx), pedido = almacen.obtener('noche', MEDIDA)

    // Act
    almacen.vaciar(); soltar(); await pedido

    // Assert
    expect(almacen.guardadas('noche', MEDIDA)).toBeUndefined()
  })
})
