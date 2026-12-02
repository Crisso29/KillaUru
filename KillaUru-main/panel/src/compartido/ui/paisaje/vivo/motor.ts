import type { Animacion } from './animados'
import { Medidor } from './arranque'
import { construirCapas, type Capas } from './capas'
import { pintarCuadro } from './cuadro'
import { ajustarEscena, marco } from './estado'
import { nuevoEstadoAuto } from './movimiento'
import type { Modo } from './paletas'
import { claveCapas, hayQueRepintar, type Medida } from './repintado'
import { contexto, lienzoNuevo } from './utilidades'

/** Lo que el componente necesita del fondo: cambiar de tema y apagarlo al salir de la página. */
export interface FondoEnMarcha { cambiarModo(modo: Modo): void; detener(): void }

const prefiereQuieto = (): boolean => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * La medida que pide el fondo ahora: el encuadre 16:9 que lo cubre (como la foto, con `object-fit: cover`) y la
 * densidad (hasta 2×, más no se nota). Se mide el fondo y no la ventana: con zoom alto la página baja y el fondo es
 * más alto que la ventana; medido con la ventana, la animación quedaba más chica que la foto y se veían dos lunas.
 */
const medidaDe = (fondo: HTMLElement): Medida => ({ ...marco(fondo.clientWidth, fondo.clientHeight), dpr: Math.min(2, devicePixelRatio || 1) })

/**
 * Arranca el paisaje animado en el lienzo. Devuelve null si el navegador no puede dibujar en 2D (se queda el paisaje
 * fijo). `avisar(true)` dice que la animación ya puede verse (entra con un fundido) y `avisar(false)` que se oculte
 * mientras se pinta un tema nuevo: debajo queda la foto de ese tema, así el cambio se ve al instante y sin trabas.
 */
export function iniciarFondo(lienzo: HTMLCanvasElement, modo: Modo, alListo: (listo: boolean) => void): FondoEnMarcha | null {
  const ctx = lienzo.getContext('2d')
  if (!ctx) return null
  const motor = new Motor(lienzo, ctx, modo, alListo)
  motor.arrancar()
  return motor
}

class Motor implements FondoEnMarcha {
  private readonly cache = new Map<string, Capas>()
  private an: Animacion | null = null
  private medida: Medida = { ancho: 0, alto: 0, dpr: 1 }
  private generacion = 0
  private cuadroPedido = 0
  private ultimo = 0
  private reloj = 0
  private esperaTamano: ReturnType<typeof setTimeout> | undefined
  private vigia: ResizeObserver | null = null
  private readonly quieto = prefiereQuieto()
  private readonly medidor = new Medidor()
  private readonly alCambiarTamano = (): void => { clearTimeout(this.esperaTamano); this.esperaTamano = setTimeout(this.ajustarTamano, 150) }

  constructor(private readonly lienzo: HTMLCanvasElement, private readonly ctx: CanvasRenderingContext2D, private modo: Modo,
    private readonly avisar: (listo: boolean) => void) {}

  /** El fondo es el contenedor del lienzo: el mismo que cubre la foto. */
  private get fondo(): HTMLElement { return this.lienzo.parentElement ?? document.documentElement }

  /** Vigila el tamaño del fondo: cambia con la ventana, con el zoom y cuando la tarjeta crece (un aviso de error). */
  arrancar(): void {
    this.medida = medidaDe(this.fondo)
    if (typeof ResizeObserver === 'function') { this.vigia = new ResizeObserver(this.alCambiarTamano); this.vigia.observe(this.fondo) }
    this.reconstruir(false)
    if (!this.quieto) this.cuadroPedido = requestAnimationFrame(this.bucle)
  }

  /** Un tema ya pintado vuelve al instante; uno nuevo se pinta con la animación oculta (ver `reconstruir`). */
  cambiarModo(modo: Modo): void {
    if (modo === this.modo) return
    this.modo = modo
    this.reconstruir(false)
  }

  detener(): void {
    this.generacion++
    cancelAnimationFrame(this.cuadroPedido); clearTimeout(this.esperaTamano)
    this.vigia?.disconnect()
    this.cache.clear()
  }

  /** Zoom o ventana nueva: casi siempre basta estirar lo pintado; se repinta solo si faltan píxeles (`hayQueRepintar`). */
  private readonly ajustarTamano = (): void => {
    const nueva = medidaDe(this.fondo)
    if (!hayQueRepintar(this.medida, nueva)) { this.estirar(); return }
    this.cache.clear(); this.medida = nueva
    this.reconstruir(true)
  }

  /** El lienzo conserva sus píxeles y el navegador lo muestra al tamaño de la pantalla, como una foto ampliada. */
  private estirar(): void {
    const { ancho, alto } = marco(this.fondo.clientWidth, this.fondo.clientHeight)
    this.lienzo.style.width = `${ancho}px`; this.lienzo.style.height = `${alto}px`
  }

  /** Prepara las capas del modo actual, a la medida pintada, sin detener la animación de las capas anteriores. */
  private reconstruir(cambioDeTamano: boolean): void {
    const { ancho, alto, dpr } = this.medida, generacion = ++this.generacion
    const copia = cambioDeTamano ? null : this.copiaDelLienzo()
    ajustarEscena(ancho, alto, dpr, this.modo)
    this.lienzo.width = Math.round(ancho * dpr); this.lienzo.height = Math.round(alto * dpr)
    this.estirar()
    const guardadas = this.cache.get(claveCapas(this.modo, this.medida))
    if (guardadas) { this.usarCapas(guardadas, copia); return }
    if (this.an) this.avisar(false)
    void this.pintarTema(generacion).then((capas) => { if (capas) this.usarCapas(capas, null) })
  }

  /**
   * Pinta solo el tema actual, así la animación aparece cuanto antes (pintar también el otro tema doblaba la espera:
   * medido, de 1,7 s a 4,5 s). Mientras tanto se ve la foto quieta, que es el mismo paisaje.
   */
  private async pintarTema(generacion: number): Promise<Capas | null> {
    const capas = await construirCapas(this.ctx, () => generacion === this.generacion)
    if (!capas || generacion !== this.generacion) return null
    this.cache.set(claveCapas(this.modo, this.medida), capas)
    return capas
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
    this.avisar(true)
  }

  private readonly bucle = (ms: number): void => {
    const real = (ms - this.ultimo) / 1000 || 0, dt = Math.min(0.05, real)
    this.ultimo = ms; this.reloj += dt
    if (this.an) { this.medir(real); pintarCuadro(this.ctx, this.an, this.reloj, dt) }
    this.cuadroPedido = requestAnimationFrame(this.bucle)
  }

  /** ¿El equipo llega a 40 cuadros por segundo? Si no, se apagan el viento y el grano (ver `Medidor`). */
  private medir(real: number): void {
    if (!this.an) return
    const ligero = this.medidor.anotar(real)
    if (ligero !== null) this.an.ligero = ligero
  }

}
