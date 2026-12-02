import { armarCapas, type Capas } from './capas'
import type { Modo } from './paletas'
import { pintorEnPagina, type Pintor } from './pintor'
import { claveCapas, type Medida } from './repintado'

/**
 * Guarda las capas ya pintadas por tema y medida, y se las pide al pintor una sola vez: si se piden de nuevo mientras
 * se pintan, se espera el mismo pedido. Si el ayudante falla, sigue con el pintor de la página.
 */
export class AlmacenCapas {
  private readonly listas = new Map<string, Capas>()
  private readonly enCamino = new Map<string, Promise<Capas | null>>()
  private version = 0

  constructor(private pintor: Pintor, private readonly ctx: CanvasRenderingContext2D,
    private readonly enPagina: () => Pintor = pintorEnPagina) {}

  /** ¿Pinta en otro hilo? Entonces el otro tema puede pedirse por detrás sin trabar la animación. */
  get aparte(): boolean { return this.pintor.aparte }

  guardadas(modo: Modo, medida: Medida): Capas | undefined { return this.listas.get(claveCapas(modo, medida)) }

  obtener(modo: Modo, medida: Medida, seguir?: () => boolean): Promise<Capas | null> {
    const clave = claveCapas(modo, medida), lista = this.listas.get(clave)
    if (lista) return Promise.resolve(lista)
    const enCamino = this.enCamino.get(clave) ?? this.pedir(modo, medida, clave, seguir)
    this.enCamino.set(clave, enCamino)
    return enCamino
  }

  /** La pantalla creció: lo guardado ya no sirve, y lo que llegue de pedidos anteriores tampoco se guarda. */
  vaciar(): void { this.version++; this.listas.clear(); this.enCamino.clear() }

  cerrar(): void { this.vaciar(); this.pintor.cerrar() }

  private async pedir(modo: Modo, medida: Medida, clave: string, seguir?: () => boolean): Promise<Capas | null> {
    const version = this.version
    const pintadas = await this.pintor.pintar(modo, medida, seguir).catch(() => {
      this.pintor = this.enPagina()
      return this.pintor.pintar(modo, medida, seguir)
    })
    if (version !== this.version) return null
    this.enCamino.delete(clave)
    if (!pintadas) return null
    const capas = armarCapas(pintadas, this.ctx)
    this.listas.set(clave, capas)
    return capas
  }
}
