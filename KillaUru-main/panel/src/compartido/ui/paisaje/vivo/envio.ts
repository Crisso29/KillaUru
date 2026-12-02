import type { CapasPintadas } from './capas'
import type { Imagen } from './utilidades'

/**
 * Las mismas capas con cada imagen cambiada por `cambiar`, y los datos del paisaje (posiciones, velocidades) intactos.
 * El ayudante lo usa para convertir sus lienzos en `ImageBitmap` antes de entregarlos.
 */
export function mapearImagenes(capas: CapasPintadas, cambiar: (imagen: Imagen) => Imagen): CapasPintadas {
  return {
    ...capas,
    cielo: cambiar(capas.cielo), lejanos: cambiar(capas.lejanos), medios: cambiar(capas.medios), frente: cambiar(capas.frente),
    arboles: capas.arboles.map((arbol) => ({ ...arbol, img: cambiar(arbol.img) })),
    nubes: capas.nubes.map((nube) => ({ ...nube, img: cambiar(nube.img) })),
    bandas: capas.bandas.map((banda) => ({ ...banda, img: cambiar(banda.img) })),
    brillos: capas.brillos.map(cambiar), polen: cambiar(capas.polen), marca: cambiar(capas.marca), vineta: cambiar(capas.vineta),
    texturasGrano: capas.texturasGrano.map(cambiar),
  }
}

/**
 * Cada imagen de las capas, una sola vez: es la lista de lo que se entrega sin copiar (`postMessage` con transferencia).
 * Si una imagen se repite en la lista, el navegador rechaza el envío entero.
 */
export function imagenesDe(capas: CapasPintadas): Imagen[] {
  const juntas = new Set<Imagen>()
  mapearImagenes(capas, (imagen) => { juntas.add(imagen); return imagen })
  return [...juntas]
}
