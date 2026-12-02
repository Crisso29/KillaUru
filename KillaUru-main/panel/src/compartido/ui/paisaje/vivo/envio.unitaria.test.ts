// Fondo vivo (2026-12-02): el ayudante entrega las capas como imágenes que se pasan sin copiarse. Si se olvida una,
// llega vacía (el paisaje sale con un hueco); si se repite, el navegador rechaza el envío entero.
import { describe, it, expect } from 'vitest'
import type { CapasPintadas } from './capas'
import { imagenesDe, mapearImagenes } from './envio'
import type { Imagen } from './utilidades'

const imagen = (nombre: string) => ({ nombre, width: 1, height: 1 }) as unknown as Imagen

function capasDeMuestra(): CapasPintadas {
  return {
    modo: 'noche', cielo: imagen('cielo'), lejanos: imagen('lejanos'), medios: imagen('medios'), altoMontes: 300,
    frente: imagen('frente'),
    arboles: [{ z: 9, img: imagen('pino'), x: 10, y: 20, ancho: 30, alto: 40, base: 50, fase: 1, vaiven: 0.01 }],
    estrellas: [], luciernagas: [],
    nubes: [{ img: imagen('nube'), x: 0, y: 0, ancho: 100, vel: 3 }],
    bandas: [{ img: imagen('niebla'), y: 0, alto: 10, escala: 1, vel: 6, alfa: 0.4 }],
    brillos: [imagen('brillo-1'), imagen('brillo-2')], polen: imagen('polen'), marca: imagen('marca'), vineta: imagen('vineta'),
    texturasGrano: [imagen('grano')],
  }
}

const nombres = (imagenes: Imagen[]) => imagenes.map((img) => (img as unknown as { nombre: string }).nombre)

describe('imagenesDe', () => {
  it('junta cada imagen de las capas una sola vez, para entregarlas sin copiar', () => {
    // Arrange
    const capas = capasDeMuestra()

    // Act
    const imagenes = imagenesDe(capas)

    // Assert
    expect(nombres(imagenes).sort()).toEqual(['brillo-1', 'brillo-2', 'cielo', 'frente', 'grano', 'lejanos', 'marca',
      'medios', 'niebla', 'nube', 'pino', 'polen', 'vineta'])
  })

  it('no repite una imagen aunque aparezca en dos lugares', () => {
    // Arrange
    const capas = capasDeMuestra()
    capas.marca = capas.polen

    // Act
    const imagenes = imagenesDe(capas)

    // Assert
    expect(new Set(imagenes).size).toBe(imagenes.length)
  })
})

describe('mapearImagenes', () => {
  it('cambia solo las imágenes y deja igual los datos del paisaje', () => {
    // Arrange
    const capas = capasDeMuestra()

    // Act
    const cambiadas = mapearImagenes(capas, (img) => imagen(`${nombres([img])[0]}*`))

    // Assert
    expect(nombres(imagenesDe(cambiadas)).every((nombre) => nombre.endsWith('*'))).toBe(true)
    expect(cambiadas.arboles[0]).toMatchObject({ x: 10, y: 20, z: 9 })
    expect(cambiadas.altoMontes).toBe(300)
  })
})
