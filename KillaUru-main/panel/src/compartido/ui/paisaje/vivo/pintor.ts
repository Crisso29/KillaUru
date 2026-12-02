import { pintarCapas, type CapasPintadas } from './capas'
import { ajustarEscena, esc } from './estado'
import type { Modo } from './paletas'
import type { Medida } from './repintado'

/**
 * Quien pinta las capas. `aparte` dice si lo hace en otro hilo (el ayudante): entonces el motor puede mostrar un tema
 * y pedir el otro por detrás sin que la animación se trabe.
 */
export interface Pintor {
  readonly aparte: boolean
  pintar(modo: Modo, medida: Medida, seguir?: () => boolean): Promise<CapasPintadas | null>
  cerrar(): void
}

/** Lo que viaja al ayudante y lo que vuelve. El `id` une cada respuesta con su pedido. */
export interface Pedido { id: number; modo: Modo; medida: Medida }
export interface Respuesta { id: number; capas: CapasPintadas | null }

/** Lo que se usa de un `Worker`: así las pruebas pueden poner un ayudante falso. */
export interface Ayudante {
  postMessage(pedido: Pedido): void
  addEventListener(tipo: 'message' | 'error', oyente: (evento: MessageEvent<Respuesta> | Event) => void): void
  terminate(): void
}

type Pendientes = Map<number, { listo: (capas: CapasPintadas | null) => void; fallo: (error: Error) => void }>

const FALLA = 'El ayudante del paisaje falló'

/** Le pide las capas al ayudante. Si el ayudante falla, todo pedido falla y el almacén pasa a pintar en la página. */
export function pintorEnAyudante(ayudante: Ayudante): Pintor {
  const pendientes: Pendientes = new Map()
  let siguiente = 0, roto = false
  escuchar(ayudante, pendientes, () => { roto = true })
  return {
    aparte: true,
    pintar: (modo, medida) => new Promise((listo, fallo) => {
      if (roto) { fallo(new Error(FALLA)); return }
      const id = ++siguiente
      pendientes.set(id, { listo, fallo }); ayudante.postMessage({ id, modo, medida })
    }),
    cerrar: () => ayudante.terminate(),
  }
}

/** Cada respuesta va a su pedido por el `id`; si el ayudante se cae, fallan todos los que esperaban. */
function escuchar(ayudante: Ayudante, pendientes: Pendientes, alRomperse: () => void): void {
  ayudante.addEventListener('message', (evento) => {
    const { id, capas } = (evento as MessageEvent<Respuesta>).data
    pendientes.get(id)?.listo(capas); pendientes.delete(id)
  })
  ayudante.addEventListener('error', () => {
    alRomperse()
    pendientes.forEach(({ fallo }) => fallo(new Error(FALLA)))
    pendientes.clear()
  })
}

/**
 * Pinta en la página, como antes del ayudante: para navegadores sin `OffscreenCanvas` o si el ayudante falla. Cambia
 * el tema de la escena mientras pinta y lo devuelve al terminar, salvo que otro pedido ya la haya tomado.
 */
export function pintorEnPagina(): Pintor {
  return {
    aparte: false,
    pintar: async (modo, { ancho, alto, dpr }, seguir = () => true) => {
      const antes = esc.modo
      ajustarEscena(ancho, alto, dpr, modo)
      const capas = await pintarCapas(seguir)
      if (seguir()) ajustarEscena(ancho, alto, dpr, antes)
      return capas
    },
    cerrar: () => undefined,
  }
}

/** El ayudante si el navegador lo permite (`Worker` y `OffscreenCanvas`, desde Safari 17); si no, la página. */
export function crearPintor(): Pintor {
  if (typeof Worker !== 'function' || typeof OffscreenCanvas !== 'function') return pintorEnPagina()
  try {
    return pintorEnAyudante(new Worker(new URL('./pintor.worker.ts', import.meta.url), { type: 'module' }) as Ayudante)
  } catch {
    return pintorEnPagina()
  }
}
