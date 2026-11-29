// T110 — grupos en el mapa: ícono a pedido, tocar para abrir y repintar con el tema (FR-056, FR-054)
import { describe, it, expect, vi, beforeEach } from 'vitest'
import type maplibregl from 'maplibre-gl'
import { escucharGrupos, repintarGrupos } from './eventosGrupos'
import { CAPA_GRUPOS } from './capas'

const icono = {} as ImageData
vi.mock('./iconoGrupo', () => ({ dibujarGrupo: vi.fn(() => icono) }))

type Manejador = (evento: unknown) => void

/** Mapa falso: guarda los manejadores para dispararlos a mano y anota las imágenes. */
function mapaFalso(imagenes: string[] = []) {
  const manejadores = new Map<string, Manejador>()
  const fuente = { getClusterExpansionZoom: vi.fn().mockResolvedValue(11) }
  const mapa = {
    on: (tipo: string, capaOManejador: string | Manejador, manejador?: Manejador) => {
      const clave = typeof capaOManejador === 'string' ? `${tipo}:${capaOManejador}` : tipo
      manejadores.set(clave, (manejador ?? capaOManejador) as Manejador)
    },
    hasImage: (id: string) => imagenes.includes(id),
    addImage: vi.fn(),
    updateImage: vi.fn(),
    listImages: () => imagenes,
    getSource: () => fuente,
    getCanvas: () => ({ style: { cursor: '' } }),
    easeTo: vi.fn(),
    getZoom: () => 6,
  }
  const disparar = (clave: string, evento: unknown = {}) => manejadores.get(clave)?.(evento)
  return { mapa, fuente, disparar, comoMapa: mapa as unknown as maplibregl.Map }
}

describe('escucharGrupos', () => {
  let falso: ReturnType<typeof mapaFalso>
  beforeEach(() => { falso = mapaFalso() })

  it('dibuja el ícono de un grupo cuando el mapa lo pide', () => {
    // Arrange
    escucharGrupos(falso.comoMapa)

    // Act
    falso.disparar('styleimagemissing', { id: 'grupo-4-12' })

    // Assert
    expect(falso.mapa.addImage).toHaveBeenCalledWith('grupo-4-12', icono, { pixelRatio: 2 })
  })

  it('no dibuja nada para nombres que no son de grupo', () => {
    // Arrange
    escucharGrupos(falso.comoMapa)

    // Act
    falso.disparar('styleimagemissing', { id: 'lleno-4' })

    // Assert
    expect(falso.mapa.addImage).not.toHaveBeenCalled()
  })

  it('tocar un grupo acerca hasta separarlo', async () => {
    // Arrange
    escucharGrupos(falso.comoMapa)
    const grupo = { geometry: { type: 'Point', coordinates: [-74, -13] }, properties: { cluster_id: 5 } }

    // Act
    falso.disparar(`click:${CAPA_GRUPOS}`, { features: [grupo] })
    await vi.waitFor(() => expect(falso.mapa.easeTo).toHaveBeenCalled())

    // Assert
    expect(falso.fuente.getClusterExpansionZoom).toHaveBeenCalledWith(5)
    expect(falso.mapa.easeTo).toHaveBeenCalledWith({ center: [-74, -13], zoom: 11 })
  })
})

describe('repintarGrupos', () => {
  it('con el tema nuevo repinta solo los íconos de grupo ya dibujados', () => {
    // Arrange
    const { mapa, comoMapa } = mapaFalso(['grupo-2-3', 'lleno-2', 'grupo-5-1.2k'])

    // Act
    repintarGrupos(comoMapa)

    // Assert
    expect(mapa.updateImage.mock.calls.map(([clave]) => clave)).toEqual(['grupo-2-3', 'grupo-5-1.2k'])
  })

  it('sin mapa todavía no hace nada', () => {
    // Arrange — el tema cambia antes de que el mapa exista

    // Act
    const repintar = () => repintarGrupos(null)

    // Assert
    expect(repintar).not.toThrow()
  })
})
