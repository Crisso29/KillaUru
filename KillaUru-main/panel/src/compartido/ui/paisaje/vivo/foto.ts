import type { Animacion } from './animados'
import { armarCapas, pintarCapas } from './capas'
import { pintarCuadro } from './cuadro'
import { ajustarEscena } from './estado'
import { nuevoEstadoAuto } from './movimiento'
import type { Modo } from './paletas'
import { contexto, lienzoNuevo } from './utilidades'

/**
 * Foto quieta del paisaje en el instante en que arranca la animación (tiempo 0), sin auto, luciérnagas ni grano: eso
 * lo agrega la animación al entrar con su fundido. La genera `scripts/generar-fotos-fondo.mjs`; el login la muestra
 * mientras se pinta el paisaje animado, así nunca se ve otro dibujo.
 */
export async function pintarFoto(modo: Modo, ancho: number, alto: number): Promise<HTMLCanvasElement> {
  ajustarEscena(ancho, alto, 1, modo)
  const lienzo = lienzoNuevo(ancho, alto), ctx = contexto(lienzo), pintadas = await pintarCapas(() => true)
  if (!pintadas) throw new Error('No se pudieron pintar las capas del fondo')
  const capas = armarCapas(pintadas, ctx)
  const auto = { ...nuevoEstadoAuto(), espera: 1 }
  const an: Animacion = { capas: { ...capas, luciernagas: [] }, auto, ligero: true, fugaz: null, proxFugaz: 6, grano: 0, previo: null, fundido: 0 }
  pintarCuadro(ctx, an, 0, 0, true)
  return lienzo
}
