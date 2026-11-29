// T106 — al cambiar de tema, los íconos del mapa se vuelven a pintar con los colores nuevos (FR-054)
import { describe, it, expect, vi } from 'vitest'
import { repintarIconos, type MapaConIconos } from './repintarIconos'

const datos = {} as ImageData

function mapaFalso(cargados: string[]): MapaConIconos & { updateImage: ReturnType<typeof vi.fn> } {
  return { hasImage: (clave: string) => cargados.includes(clave), updateImage: vi.fn() }
}

describe('repintarIconos', () => {
  it('reemplaza cada ícono que el mapa ya tiene', () => {
    // Arrange
    const mapa = mapaFalso(['a', 'b'])

    // Act
    repintarIconos(mapa, [{ clave: 'a', datos }, { clave: 'b', datos }])

    // Assert
    expect(mapa.updateImage).toHaveBeenCalledTimes(2)
    expect(mapa.updateImage).toHaveBeenCalledWith('a', datos)
  })

  it('no toca los que aún no se cargaron: los agregará la carga del estilo', () => {
    // Arrange
    const mapa = mapaFalso([])

    // Act
    repintarIconos(mapa, [{ clave: 'a', datos }])

    // Assert
    expect(mapa.updateImage).not.toHaveBeenCalled()
  })

  it('sin mapa creado no hace nada', () => {
    // Arrange y Act
    const ejecutar = () => repintarIconos(null, [{ clave: 'a', datos }])

    // Assert
    expect(ejecutar).not.toThrow()
  })
})
