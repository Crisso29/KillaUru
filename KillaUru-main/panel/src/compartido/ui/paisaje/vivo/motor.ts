import type { Animacion } from './animados'
import { construirCapas, type Capas } from './capas'
import { pintarCuadro } from './cuadro'
import { ajustarEscena } from './estado'
import { nuevoEstadoAuto } from './movimiento'
import type { Modo } from './paletas'
import { contexto, lienzoNuevo } from './utilidades'

/** Lo que el componente necesita del fondo: cambiar de tema y apagarlo al salir de la página. */
export interface FondoEnMarcha { cambiarModo(modo: Modo): void; detener(): void }

const prefiereQuieto = (): boolean => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Arranca el paisaje animado en el lienzo. Devuelve null si el navegador no puede dibujar en 2D (se queda el paisaje
 * fijo). `alListo` avisa cuando el primer paisaje terminó de pintarse, para mostrarlo con un fundido.
 */
export function iniciarFondo(lienzo: HTMLCanvasElement, modo: Modo, alListo: () => void): FondoEnMarcha | null {
  const ctx = lienzo.getContext('2d')
  if (!ctx) return null
  const motor = new Motor(lienzo, ctx, modo, alListo)
  motor.arrancar()
  return motor
}

/**
 * El paisaje se pinta una sola vez, a un tamaño fijo de pantalla, y el navegador lo estira como la foto (`object-fit:
 * cover`). Así es más chico de pintar y con el zoom o una ventana nueva no se vuelve a pintar. *(Pedido del autor
 * 2026-12-02)*
 */
const MEDIDA = { ancho: 1280, alto: 720, dpr: 1 }

/** Medición de los primeros segundos: si el equipo no llega a 40 cuadros por segundo, se apagan el viento y el grano. */
interface Rendimiento { cuadros: number; segundos: number; medido: boolean }

class Motor implements FondoEnMarcha {
  private readonly cache = new Map<string, Capas>()
  private an: Animacion | null = null
  private generacion = 0
  private cuadroPedido = 0
  private ultimo = 0
  private reloj = 0
  private readonly quieto = prefiereQuieto()
  private readonly rend: Rendimiento = { cuadros: 0, segundos: 0, medido: false }

  constructor(private readonly lienzo: HTMLCanvasElement, private readonly ctx: CanvasRenderingContext2D, private modo: Modo,
    private alListo: (() => void) | null) {}

  arrancar(): void {
    this.reconstruir()
    if (!this.quieto) this.cuadroPedido = requestAnimationFrame(this.bucle)
  }

  cambiarModo(modo: Modo): void {
    if (modo === this.modo) return
    this.modo = modo
    this.reconstruir()
  }

  detener(): void {
    this.generacion++
    cancelAnimationFrame(this.cuadroPedido)
    this.cache.clear()
  }

  /** Prepara las capas del modo actual sin detener la animación de las capas anteriores. */
  private reconstruir(): void {
    const { ancho, alto, dpr } = MEDIDA, generacion = ++this.generacion
    const copia = this.copiaDelLienzo()
    ajustarEscena(ancho, alto, dpr, this.modo)
    this.lienzo.width = ancho; this.lienzo.height = alto
    const clave = this.modo, guardadas = this.cache.get(clave)
    if (guardadas) { this.usarCapas(guardadas, copia); return }
    void construirCapas(this.ctx, () => generacion === this.generacion).then((capas) => {
      if (!capas || generacion !== this.generacion) return
      this.cache.set(clave, capas); this.usarCapas(capas, copia)
    })
  }

  private copiaDelLienzo(): HTMLCanvasElement | null {
    if (!this.an || !this.lienzo.width || !this.lienzo.height) return null
    const copia = lienzoNuevo(this.lienzo.width, this.lienzo.height)
    contexto(copia).drawImage(this.lienzo, 0, 0)
    return copia
  }

  private usarCapas(capas: Capas, copia: HTMLCanvasElement | null): void {
    const previa = this.an
    this.an = {
      capas, auto: previa?.auto ?? nuevoEstadoAuto(), ligero: previa?.ligero ?? false, fugaz: null, proxFugaz: previa?.proxFugaz ?? 6,
      grano: 0, previo: this.quieto ? null : copia, fundido: copia && !this.quieto ? 1 : 0,
    }
    if (this.quieto) { this.an.auto.z = 12; pintarCuadro(this.ctx, this.an, 0, 0, true) }
    this.alListo?.(); this.alListo = null
  }

  private readonly bucle = (ms: number): void => {
    const real = (ms - this.ultimo) / 1000 || 0, dt = Math.min(0.05, real)
    this.ultimo = ms; this.reloj += dt
    this.medir(real)
    if (this.an) pintarCuadro(this.ctx, this.an, this.reloj, dt)
    this.cuadroPedido = requestAnimationFrame(this.bucle)
  }

  private medir(real: number): void {
    const { rend } = this
    if (rend.medido || this.reloj <= 1 || !this.an) return
    rend.cuadros++; rend.segundos += real
    if (this.reloj > 4) { rend.medido = true; this.an.ligero = rend.cuadros / rend.segundos < 40 }
  }
}
