// T110 — ícono de grupo: más anomalías, círculo más grande; número con contraste AA (FR-056, FR-023)
import { describe, it, expect, vi, afterEach } from 'vitest'
import { dibujarGrupo } from './iconoGrupo'

/** jsdom no dibuja en canvas: se reemplaza el contexto por uno que anota lo que se le pide. */
function contextoFalso() {
  const ctx = {
    canvas: null as unknown as HTMLCanvasElement,
    textos: [] as Array<{ texto: string; color: string }>,
    fillStyle: '',
    scale: vi.fn(), beginPath: vi.fn(), arc: vi.fn(), fill: vi.fn(), stroke: vi.fn(),
    fillText(texto: string) { this.textos.push({ texto, color: this.fillStyle }) },
    getImageData: (_x: number, _y: number, ancho: number, alto: number) => ({ width: ancho, height: alto }),
  }
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (this: HTMLCanvasElement) {
    ctx.canvas = this
    return ctx as unknown as CanvasRenderingContext2D
  } as unknown as HTMLCanvasElement['getContext'])
  return ctx
}

describe('dibujarGrupo', () => {
  afterEach(() => vi.restoreAllMocks())

  it('el grupo de cientos se dibuja más grande que el de unidades', () => {
    // Arrange
    contextoFalso()

    // Act
    const chico = dibujarGrupo({ severidad: 2, cantidad: '3' })
    const grande = dibujarGrupo({ severidad: 2, cantidad: '250' })

    // Assert — al doble para pantallas de alta densidad: (18+3)·2·2 = 84 y (24+3)·2·2 = 108
    expect(chico.width).toBe(84)
    expect(grande.width).toBe(108)
  })

  it('escribe la cantidad, oscura sobre S1–S3 y blanca sobre S4–S5', () => {
    // Arrange
    const ctx = contextoFalso()

    // Act
    dibujarGrupo({ severidad: 3, cantidad: '7' })
    dibujarGrupo({ severidad: 5, cantidad: '9' })

    // Assert
    expect(ctx.textos).toEqual([{ texto: '7', color: '#121829' }, { texto: '9', color: '#FFFFFF' }])
  })
})
