/**
 * El ayudante del paisaje (Web Worker). Pinta las capas en su propio hilo, así el hilo de la página nunca se detiene:
 * el formulario responde y el auto sigue andando mientras tanto. Entrega cada lienzo como `ImageBitmap`, que viaja sin
 * copiarse. Atiende un pedido a la vez, porque la escena (`esc`) es una sola y dos pedidos mezclarían sus medidas.
 */
import { pintarCapas } from './capas'
import { imagenesDe, mapearImagenes } from './envio'
import { ajustarEscena } from './estado'
import type { Pedido, Respuesta } from './pintor'
import type { Imagen } from './utilidades'

/** Lo que se usa del ámbito del ayudante (el tipo `DedicatedWorkerGlobalScope` choca con los tipos de la página). */
interface AmbitoAyudante {
  onmessage: ((evento: MessageEvent<Pedido>) => void) | null
  postMessage(respuesta: Respuesta, entregar: Transferable[]): void
}

const ambito = self as unknown as AmbitoAyudante
let cola: Promise<void> = Promise.resolve()

ambito.onmessage = ({ data }) => { cola = cola.then(() => atender(data)) }

async function atender({ id, modo, medida }: Pedido): Promise<void> {
  ajustarEscena(medida.ancho, medida.alto, medida.dpr, modo)
  const pintadas = await pintarCapas(() => true)
  const capas = pintadas && mapearImagenes(pintadas, aMapaDeBits)
  ambito.postMessage({ id, capas }, capas ? (imagenesDe(capas) as ImageBitmap[]) : [])
}

/** El lienzo del ayudante es un `OffscreenCanvas` (ver `lienzoNuevo`): su imagen se saca sin copiar. */
const aMapaDeBits = (imagen: Imagen): Imagen => (imagen as unknown as OffscreenCanvas).transferToImageBitmap()
