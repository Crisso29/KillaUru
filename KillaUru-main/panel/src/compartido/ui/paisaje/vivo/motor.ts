import type { Animacion } from './animados'
import { AlmacenCapas } from './almacen'
import { Estreno, Medidor } from './arranque'
import type { Capas } from './capas'
import { pintarCuadro } from './cuadro'
import { ajustarEscena, marco } from './estado'
import { nuevoEstadoAuto } from './movimiento'
import type { Modo } from './paletas'
import { crearPintor } from './pintor'
import { hayQueRepintar, otroModo, type Medida } from './repintado'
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
 * fijo). `alListo` avisa cuando la animación ya puede verse (ver `Estreno`), para mostrarla con un fundido.
 */
export function iniciarFondo(lienzo: HTMLCanvasElement, modo: Modo, alListo: () => void): FondoEnMarcha | null {
  const ctx = lienzo.getContext('2d')
  if (!ctx) return null
  const motor = new Motor(lienzo, ctx, modo, alListo)
  motor.arrancar()
  return motor
}

/** Cuadros que se dibujan invisibles antes de mostrar la animación: en ellos la tarjeta gráfica carga las capas. */
const CUADROS_DE_CALENTAMIENTO = 3

class Motor implements FondoEnMarcha {
  /** Las capas las pinta el ayudante (otro hilo) si el navegador lo permite; si no, la página. */
  private readonly almacen: AlmacenCapas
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
  private readonly estreno: Estreno
  private readonly alCambiarTamano = (): void => { clearTimeout(this.esperaTamano); this.esperaTamano = setTimeout(this.ajustarTamano, 150) }

  constructor(private readonly lienzo: HTMLCanvasElement, private readonly ctx: CanvasRenderingContext2D, private modo: Modo,
    alListo: () => void) {
    this.almacen = new AlmacenCapas(crearPintor(), ctx)
    this.estreno = new Estreno(this.quieto ? 1 : CUADROS_DE_CALENTAMIENTO, alListo)
  }

  /** El fondo es el contenedor del lienzo: el mismo que cubre la foto. */
  private get fondo(): HTMLElement { return this.lienzo.parentElement ?? document.documentElement }

  /** Vigila el tamaño del fondo: cambia con la ventana, con el zoom y cuando la tarjeta crece (un aviso de error). */
  arrancar(): void {
    this.medida = medidaDe(this.fondo)
    if (typeof ResizeObserver === 'function') { this.vigia = new ResizeObserver(this.alCambiarTamano); this.vigia.observe(this.fondo) }
    this.reconstruir(false)
    if (!this.quieto) this.cuadroPedido = requestAnimationFrame(this.bucle)
  }

  /** Con las capas del otro tema ya pintadas (ver `pintarTemas`), cambiar de tema es inmediato. */
  cambiarModo(modo: Modo): void {
    if (modo === this.modo) return
    this.modo = modo
    this.reconstruir(false)
  }

  detener(): void {
    this.generacion++
    cancelAnimationFrame(this.cuadroPedido); clearTimeout(this.esperaTamano)
    this.vigia?.disconnect()
    this.almacen.cerrar()
  }

  /** Zoom o ventana nueva: casi siempre basta estirar lo pintado; se repinta solo si faltan píxeles (`hayQueRepintar`). */
  private readonly ajustarTamano = (): void => {
    const nueva = medidaDe(this.fondo)
    if (!hayQueRepintar(this.medida, nueva)) { this.estirar(); return }
    this.almacen.vaciar(); this.medida = nueva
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
    const guardadas = this.almacen.guardadas(this.modo, this.medida)
    if (guardadas) { this.usarCapas(guardadas, copia); return }
    void this.pintarTemas(generacion).then((capas) => { if (capas) this.usarCapas(capas, copia) })
  }

  /**
   * Pide las capas del tema actual y, para que cambiar de tema sea inmediato, las del otro. Con el ayudante, el tema
   * actual se muestra apenas llega y el otro se pinta por detrás, sin trabar la animación. Sin ayudante, los dos se
   * pintan antes de mostrarse, mientras se ve la foto quieta (que es el mismo paisaje), así la pausa no se nota.
   */
  private async pintarTemas(generacion: number): Promise<Capas | null> {
    const seguir = (): boolean => generacion === this.generacion, medida = this.medida
    const capas = await this.almacen.obtener(this.modo, medida, seguir)
    if (!capas || !seguir()) return null
    const otro = this.almacen.obtener(otroModo(this.modo), medida, seguir)
    if (!this.almacen.aparte) await otro
    return seguir() ? capas : null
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
    if (this.quieto) { this.an.auto.z = 12; pintarCuadro(this.ctx, this.an, 0, 0, true); this.estreno.cuadroDibujado() }
  }

  private readonly bucle = (ms: number): void => {
    const real = (ms - this.ultimo) / 1000 || 0, dt = Math.min(0.05, real)
    this.ultimo = ms; this.reloj += dt
    if (this.an) { this.medir(real); pintarCuadro(this.ctx, this.an, this.reloj, dt); this.estreno.cuadroDibujado() }
    this.cuadroPedido = requestAnimationFrame(this.bucle)
  }

  /** Mide solo lo que ya se ve: los cuadros de calentamiento (y su pausa de carga) no dicen nada del equipo. */
  private medir(real: number): void {
    if (!this.an || !this.estreno.visible) return
    const ligero = this.medidor.anotar(real)
    if (ligero !== null) this.an.ligero = ligero
  }
}
