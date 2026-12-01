import { condor, type BandaNiebla } from './ambiente'
import type { Capas } from './capas'
import { centro, esDia, esc, niebla, proy, Z_FINAL } from './estado'
import { alzarLuciernaga, type EstadoAuto } from './movimiento'
import { rgba } from './utilidades'

/** Lo que cambia de un cuadro a otro, además del auto: la estrella fugaz y el grano de película. */
export interface Animacion {
  capas: Capas; auto: EstadoAuto; ligero: boolean; fugaz: { x: number; y: number; vida: number } | null; proxFugaz: number; grano: number
  previo: HTMLCanvasElement | null; fundido: number
}

/** Estrellas que titilan y, cada 14 a 30 s, una estrella fugaz. */
export function estrellas(ctx: CanvasRenderingContext2D, an: Animacion, tiempo: number, dt: number): void {
  for (const es of an.capas.estrellas) {
    ctx.fillStyle = `rgba(244,231,191,${es.brillo * (0.55 + 0.45 * Math.sin(tiempo * es.vel + es.fase)) * 0.6})`; ctx.fillRect(es.x, es.y, es.tam, es.tam)
  }
  an.proxFugaz -= dt
  if (!an.fugaz && an.proxFugaz <= 0) {
    const lugar = Math.random()
    an.fugaz = { x: esc.ancho * (0.05 + lugar * 0.3), y: esc.alto * (0.04 + lugar * 0.12), vida: 0 }; an.proxFugaz = 14 + Math.random() * 16
  }
  if (an.fugaz) estrellaFugaz(ctx, an, dt)
}

function estrellaFugaz(ctx: CanvasRenderingContext2D, an: Animacion, dt: number): void {
  const fugaz = an.fugaz
  if (!fugaz) return
  fugaz.vida += dt
  const uu = fugaz.vida / 0.9, x = fugaz.x + uu * esc.ancho * 0.16, y = fugaz.y + uu * esc.alto * 0.07
  const estela = ctx.createLinearGradient(x - 70, y - 30, x, y)
  estela.addColorStop(0, 'rgba(255,248,226,0)'); estela.addColorStop(1, `rgba(255,248,226,${0.7 * Math.sin(Math.PI * Math.min(1, uu))})`)
  ctx.strokeStyle = estela; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(x - 70, y - 30); ctx.lineTo(x, y); ctx.stroke()
  if (uu >= 1) an.fugaz = null
}

export function nubesYCondores(ctx: CanvasRenderingContext2D, capas: Capas, tiempo: number, dt: number): void {
  for (const nube of capas.nubes) {
    nube.x += nube.vel * dt
    if (nube.x > esc.ancho + 20) nube.x = -nube.ancho - 20
    ctx.drawImage(nube.img, nube.x, nube.y, nube.ancho, nube.img.height)
  }
  if (!esDia()) return
  condor(ctx, esc.ancho * 0.83 + Math.cos(tiempo * 0.11) * esc.ancho * 0.06, esc.alto * 0.2 + Math.sin(tiempo * 0.11) * esc.alto * 0.025, 18, tiempo, 0)
  condor(ctx, esc.ancho * 0.62 + Math.cos(tiempo * 0.11 + 2.1) * esc.ancho * 0.06, esc.alto * 0.13 + Math.sin(tiempo * 0.11 + 2.1) * esc.alto * 0.025, 11, tiempo, 2.1)
}

/** Banda de niebla que se desliza y se repite sin costura. */
export function banda(ctx: CanvasRenderingContext2D, bn: BandaNiebla | undefined, tiempo: number): void {
  if (!bn) return
  const ancho = esc.ancho * bn.escala
  ctx.globalAlpha = bn.alfa
  for (let x = ((tiempo * bn.vel) % ancho) - ancho; x < esc.ancho; x += ancho) ctx.drawImage(bn.img, x, bn.y - bn.alto / 2, ancho + 1, bn.alto)
  ctx.globalAlpha = 1
}

/** De día, las sombras de las nubes pasan sobre el campo. */
export function sombrasDeNubes(ctx: CanvasRenderingContext2D, capas: Capas): void {
  ctx.save(); ctx.beginPath(); ctx.rect(0, esc.cam.horizonte - esc.alto * 0.05, esc.ancho, esc.alto); ctx.clip()
  for (const nube of capas.nubes) {
    const x = (nube.x + nube.ancho / 2) * 1.15 - esc.ancho * 0.05, y = esc.cam.horizonte + esc.alto * (0.08 + (nube.y / esc.alto) * 0.9), rx = nube.ancho * 0.55
    const sombra = ctx.createRadialGradient(x, y, 0, x, y, rx)
    sombra.addColorStop(0, 'rgba(14,42,34,.16)'); sombra.addColorStop(1, 'rgba(14,42,34,0)')
    ctx.fillStyle = sombra; ctx.beginPath(); ctx.ellipse(x, y, rx, rx * 0.16, 0, 0, Math.PI * 2); ctx.fill()
  }
  ctx.restore()
}

/** Detección: dos anillos ocres que se abren sobre el bache y un brillo que se apaga. */
export function pings(ctx: CanvasRenderingContext2D, an: Animacion, tiempo: number): void {
  an.auto.pings = an.auto.pings.filter((pi) => tiempo - pi.inicio < 2.4)
  if (!an.auto.pings.length) return
  ctx.save(); ctx.globalCompositeOperation = esDia() ? 'source-over' : 'lighter'
  for (const pi of an.auto.pings) {
    const [x, y] = proy(centro(pi.z) + pi.x, 0, pi.z), escala = esc.cam.focal / pi.z, visible = 1 - niebla(pi.z) * 0.8
    for (const retraso of [0, 0.45]) {
      const edad = tiempo - pi.inicio - retraso, uu = edad / 1.6, rx = escala * (0.4 + uu * 2.4)
      if (edad < 0 || edad > 1.6) continue
      ctx.strokeStyle = rgba(esc.paleta.linea, (1 - uu) ** 1.5 * 0.9 * visible); ctx.lineWidth = Math.max(1, escala * 0.035 * (1 - uu * 0.5))
      ctx.beginPath(); ctx.ellipse(x, y, rx, (rx * esc.cam.altura) / pi.z, 0, 0, Math.PI * 2); ctx.stroke()
    }
    const tam = escala * 0.9
    ctx.globalAlpha = (1 - (tiempo - pi.inicio) / 2.4) * visible * 0.9; ctx.drawImage(an.capas.marca, x - tam / 2, y - tam / 2, tam, tam); ctx.globalAlpha = 1
  }
  ctx.restore()
}

/** Luciérnagas de noche (prenden y apagan despacio) o polen de día; al pasar el auto se alzan. */
export function particulas(ctx: CanvasRenderingContext2D, an: Animacion, tiempo: number, dt: number): void {
  const dia = esDia(), autoVisible = an.auto.espera <= 0 && an.auto.z < Z_FINAL
  ctx.save(); ctx.globalCompositeOperation = 'lighter'
  an.capas.luciernagas.forEach((lu, i) => {
    alzarLuciernaga(lu, an.auto.z, autoVisible, dt)
    const x = centro(lu.z) + lu.lado * (lu.dist + Math.sin(tiempo * 0.27 + lu.deriva) * 0.7 + lu.alza * 0.6)
    const [px, py] = proy(x, lu.y0 + Math.sin(tiempo * 0.45 + lu.fase * 2) * 0.35 + lu.alza, lu.z + Math.sin(tiempo * 0.2 + lu.fase) * 0.5)
    if (px < -20 || px > esc.ancho + 20 || py < -20) return
    const pulso = 0.5 + 0.5 * Math.sin(tiempo * lu.frec + lu.fase), lejos = 1 - niebla(lu.z) * 0.75
    const tam = Math.max(dia ? 5 : 9, ((dia ? 0.2 : 0.45) / lu.z) * esc.cam.focal), img = dia ? an.capas.polen : an.capas.brillos[i % 4]
    ctx.globalAlpha = dia ? 0.28 * lejos : (0.12 + 0.88 * pulso ** 3) * lejos
    if (img) ctx.drawImage(img, px - tam / 2, py - tam / 2, tam, tam)
  })
  ctx.restore()
}

/** Grano de película: quita el bandeo de los degradados (se apaga en equipos lentos). */
export function grano(ctx: CanvasRenderingContext2D, an: Animacion): void {
  an.grano = (an.grano + 1) % 6
  const patron = an.capas.granos[an.grano >> 1], dx = Math.floor(Math.random() * 192), dy = Math.floor(Math.random() * 192)
  if (!patron) return
  ctx.save(); ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = esDia() ? 0.02 : 0.04; ctx.fillStyle = patron
  ctx.translate(-dx, -dy); ctx.fillRect(dx, dy, esc.ancho, esc.alto); ctx.restore()
}
