import { banda, estrellas, grano, nubesYCondores, particulas, pings, sombrasDeNubes, type Animacion } from './animados'
import { dibujarAutoEn, haces } from './auto'
import { CARRIL, centro, conModo, esDia, esc, niebla, proy, Z_FINAL } from './estado'
import { moverAuto } from './movimiento'

/**
 * Un cuadro de la animación, de atrás hacia adelante. Los árboles y el auto se ordenan por distancia: el auto pasa
 * delante de los pinos lejanos y detrás de los cercanos. Se pinta con el modo de las capas listas, aunque el tema ya
 * haya cambiado y las nuevas todavía se estén preparando.
 */
export function pintarCuadro(ctx: CanvasRenderingContext2D, an: Animacion, tiempo: number, dt: number, quieto = false): void {
  conModo(an.capas.modo, () => {
    fondo(ctx, an, tiempo, dt)
    if (!quieto) moverAuto(an.auto, dt, tiempo)
    pings(ctx, an, tiempo)
    arbolesYAuto(ctx, an, tiempo)
    particulas(ctx, an, tiempo, dt)
    ctx.drawImage(an.capas.vineta, 0, 0, esc.ancho, esc.alto)
    if (!an.ligero) grano(ctx, an)
    fundidoDelTemaAnterior(ctx, an, dt)
  })
}

function fondo(ctx: CanvasRenderingContext2D, an: Animacion, tiempo: number, dt: number): void {
  const { capas } = an, [lejana, media, cercana] = capas.bandas
  ctx.setTransform(esc.dpr, 0, 0, esc.dpr, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'
  ctx.drawImage(capas.cielo, 0, 0, esc.ancho, esc.alto)
  if (!esDia()) estrellas(ctx, an, tiempo, dt)
  nubesYCondores(ctx, capas, tiempo, dt)
  ctx.drawImage(capas.lejanos, 0, 0, esc.ancho, capas.altoMontes); banda(ctx, lejana, tiempo)
  ctx.drawImage(capas.medios, 0, 0, esc.ancho, capas.altoMontes); banda(ctx, media, tiempo)
  ctx.drawImage(capas.frente, 0, 0, esc.ancho, esc.alto); banda(ctx, cercana, tiempo)
  if (esDia()) sombrasDeNubes(ctx, capas)
}

/** El viento inclina cada árbol desde su base (se apaga en equipos lentos). */
function arbolesYAuto(ctx: CanvasRenderingContext2D, an: Animacion, tiempo: number): void {
  const { dpr } = esc, prof = an.auto.z, visible = an.auto.espera <= 0 && prof < Z_FINAL
  if (visible && !esDia()) haces(ctx, prof)
  let dibujado = !visible
  for (const ar of an.capas.arboles) {
    if (!dibujado && ar.z < prof) { ctx.setTransform(dpr, 0, 0, dpr, 0, 0); dibujarAuto(ctx, an, tiempo); dibujado = true }
    const vaiven = an.ligero ? 0 : (Math.sin(tiempo * 0.8 + ar.fase) + 0.35 * Math.sin(tiempo * 2.1 + ar.fase * 1.7)) * ar.vaiven
    ctx.setTransform(dpr, 0, dpr * vaiven, dpr, -dpr * vaiven * ar.base, 0); ctx.drawImage(ar.img, ar.x, ar.y, ar.ancho, ar.alto)
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  if (!dibujado) dibujarAuto(ctx, an, tiempo)
}

/** El auto con su reflejo rojo en el asfalto (de noche) y el salto al pasar un bache. */
function dibujarAuto(ctx: CanvasRenderingContext2D, an: Animacion, tiempo: number): void {
  const prof = an.auto.z, [x, y] = proy(centro(prof) + CARRIL, 0, prof), escala = esc.cam.focal / prof, alfa = Math.max(0, 1 - niebla(prof) * 1.25)
  if (!esDia()) reflejoRojo(ctx, x, y, escala, alfa)
  const salto = an.auto.golpe * escala * 0.05 * Math.abs(Math.sin((tiempo - an.auto.tGolpe) * 22))
  dibujarAutoEn(ctx, x, y + Math.sin(tiempo * 9) * escala * 0.004 - salto, escala, alfa, tiempo)
}

function reflejoRojo(ctx: CanvasRenderingContext2D, x: number, y: number, escala: number, alfa: number): void {
  ctx.save(); ctx.globalCompositeOperation = 'lighter'
  const reflejo = ctx.createRadialGradient(x, y + escala * 0.05, 0, x, y + escala * 0.05, escala * 1.4)
  reflejo.addColorStop(0, `rgba(255,70,85,${0.16 * alfa})`); reflejo.addColorStop(1, 'rgba(255,70,85,0)')
  ctx.fillStyle = reflejo; ctx.beginPath(); ctx.ellipse(x, y + escala * 0.08, escala * 1.4, escala * 0.3, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore()
}

/** Al cambiar de tema, la imagen anterior se desvanece encima de la nueva. */
function fundidoDelTemaAnterior(ctx: CanvasRenderingContext2D, an: Animacion, dt: number): void {
  if (!an.previo || an.fundido <= 0) return
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = Math.min(1, an.fundido)
  ctx.drawImage(an.previo, 0, 0); ctx.globalAlpha = 1; ctx.setTransform(esc.dpr, 0, 0, esc.dpr, 0, 0)
  an.fundido -= dt * 1.2
  if (an.fundido <= 0) an.previo = null
}
