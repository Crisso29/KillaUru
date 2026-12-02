import { astro, esDia, esc } from './estado'
import { LUCIERNAGAS } from './paletas'
import { azar, contexto, en, fbm2, fbm2p, lienzoNuevo, mezcla, pixeles, rgb, rgba, ruido2, sat } from './utilidades'

/** Luciérnaga (de noche) o mota de polen (de día) a un costado de la vía. `alza` sube cuando pasa el auto. */
export interface Luciernaga { z: number; lado: number; dist: number; y0: number; fase: number; frec: number; deriva: number; alza: number }
export interface Estrella { x: number; y: number; brillo: number; fase: number; vel: number; tam: number }
export interface Nube { img: HTMLCanvasElement; x: number; y: number; ancho: number; vel: number }
export interface BandaNiebla { img: HTMLCanvasElement; y: number; alto: number; escala: number; vel: number; alfa: number }

export function crearLuciernagas(cantidad: number, dia: boolean): Luciernaga[] {
  const az = azar(dia ? 404 : 303)
  return Array.from({ length: cantidad }, () => ({
    z: 4.5 + az() ** 1.2 * 52, lado: az() < 0.5 ? -1 : 1, dist: 3.9 + az() ** 1.4 * 11, y0: 0.25 + az() * 2.6,
    fase: az() * 6.28, frec: 0.6 + az() * 1.4, deriva: az() * 6.28, alza: 0,
  }))
}

/** Brillo redondo ya pintado: dibujarlo cada cuadro es más barato que un degradado. */
export function brillo(tono: string): HTMLCanvasElement {
  const lienzo = lienzoNuevo(64, 64), ctx = contexto(lienzo), grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
  grad.addColorStop(0, '#FFFFFF'); grad.addColorStop(0.12, rgba(tono, 1)); grad.addColorStop(0.35, rgba(tono, 0.35)); grad.addColorStop(1, rgba(tono, 0))
  ctx.fillStyle = grad; ctx.fillRect(0, 0, 64, 64)
  return lienzo
}

export const brillosLuciernaga = (): HTMLCanvasElement[] => LUCIERNAGAS.map(brillo)

/** Estrellas que titilan (las fijas ya están en el cielo). */
export function crearEstrellas(): Estrella[] {
  const az = azar(12), luna = astro()
  return Array.from({ length: 260 }, () => ({
    x: az() * esc.ancho, y: az() ** 1.6 * esc.cam.horizonte * 0.88, brillo: 0.3 + az() * 1.3, fase: az() * 6.28, vel: 0.5 + az() * 2, tam: 1 + az() ** 4 * 1.4,
  })).filter((es) => Math.hypot(es.x - luna.x, es.y - luna.y) > luna.radio * 2.4)
}

/** Nube con volumen: densidad de ruido y luz que viene del astro. */
function nube(ancho: number, semilla: number): HTMLCanvasElement {
  const dia = esDia(), an = Math.ceil(ancho), al = Math.ceil(ancho * (dia ? 0.38 : 0.14)), px = pixeles(an, al), datos = px.imagen.data
  const claro = rgb(dia ? '#FFFFFF' : mezcla(esc.paleta.astro, '#9DBCC4', 0.5)), oscuro = rgb(dia ? '#93AAB4' : '#12303A')
  const dens = densidadNube(an, al, ruido2(semilla), dia)
  for (let j = 0; j < al; j++) for (let i = 0; i < an; i++) {
    const valor = dens(i, j)
    if (valor <= 0) continue
    const luz = sat(0.62 + (valor - dens(i - 6, j - 8)) * 1.6 + (0.5 - j / al) * 0.7) * (dia ? 1 : 0.8), of = (j * an + i) * 4
    for (let ca = 0; ca < 3; ca++) datos[of + ca] = en(oscuro, ca) + (en(claro, ca) - en(oscuro, ca)) * luz
    datos[of + 3] = valor * (dia ? 0.95 : 0.42) * 255
  }
  px.ctx.putImageData(px.imagen, 0, 0)
  return px.lienzo
}

function densidadNube(an: number, al: number, rd: ReturnType<typeof ruido2>, dia: boolean): (x: number, y: number) => number {
  const sx = dia ? 60 : 70, sy = dia ? 60 : 16
  return (x, y) => {
    const dx = (x / an - 0.5) / 0.5, dy = dia ? (y / al - 0.58) / 0.42 : (y / al - 0.5) / 0.5
    const forma = dia ? 1 - dx * dx - (dy < 0 ? dy * dy : dy * dy * 3.5) : 1 - dx * dx - dy * dy * 1.2
    return sat((fbm2(rd, x / sx, y / sy, 5) - 0.5 + forma * 0.42) * 3.2)
  }
}

export function crearNubes(): Nube[] {
  // Las nubes crecen con la pantalla (medidas pensadas para 1440 px): así la foto quieta y la animación coinciden
  const dia = esDia(), az = azar(dia ? 61 : 62), escala = esc.ancho / 1440
  return Array.from({ length: dia ? 6 : 5 }, (_, i) => {
    const ancho = ((dia ? 280 : 360) + az() * 240) * escala
    return { img: nube(ancho, 100 + i), x: az() * esc.ancho, y: esc.alto * (dia ? 0.05 + az() * 0.25 : 0.1 + az() * 0.22), ancho, vel: ((dia ? 5 : 3) + az() * 6) * escala }
  })
}

/** Banda de niebla que se repite sin costura a lo ancho, teñida con el color de la niebla. */
function texturaNiebla(semilla: number): HTMLCanvasElement {
  const an = 512, al = 128, px = pixeles(an, al), datos = px.imagen.data, rd = ruido2(semilla)
  for (let j = 0; j < al; j++) {
    const perfil = Math.exp(-(((j / al - 0.5) / 0.22) ** 2))
    for (let i = 0; i < an; i++) {
      const dens = fbm2p(rd, (i / an) * 8, (j / al) * 2 + 3, 5, 8), of = (j * an + i) * 4
      datos[of] = 255; datos[of + 1] = 255; datos[of + 2] = 255; datos[of + 3] = (0.4 + 0.6 * sat((dens - 0.32) * 1.8)) * perfil * 255
    }
  }
  px.ctx.putImageData(px.imagen, 0, 0); px.ctx.globalCompositeOperation = 'source-in'
  px.ctx.fillStyle = esc.paleta.niebla; px.ctx.fillRect(0, 0, an, al)
  return px.lienzo
}

/** Tres bandas de niebla que se deslizan entre las cordilleras, cada una a su paso. */
export function crearBandas(): BandaNiebla[] {
  const { alto, cam } = esc, dia = esDia(), hy = cam.horizonte
  return [
    { img: texturaNiebla(201), y: hy - alto * 0.1, alto: alto * 0.14, escala: 1.6, vel: 6, alfa: dia ? 0.55 : 0.42 },
    { img: texturaNiebla(202), y: hy - alto * 0.035, alto: alto * 0.08, escala: 1.2, vel: 9, alfa: dia ? 0.5 : 0.4 },
    { img: texturaNiebla(203), y: hy + alto * 0.008, alto: alto * 0.05, escala: 0.9, vel: 13, alfa: dia ? 0.42 : 0.36 },
  ]
}

/** Cóndor planeando (de día); aletea de vez en cuando y se ladea al girar. */
export function condor(ctx: CanvasRenderingContext2D, x: number, y: number, tam: number, tiempo: number, fase: number): void {
  const aleteo = Math.sin(tiempo * 1.3 + fase) > 0.97 ? Math.sin(tiempo * 14) * 0.25 : 0
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(tiempo * 0.25 + fase) * 0.25); ctx.scale(tam, tam); ctx.fillStyle = '#1A2629'
  ctx.beginPath()
  for (const lado of [-1, 1]) {
    ctx.moveTo(0, 0); ctx.quadraticCurveTo(lado * 0.5, -0.25 - aleteo, lado, -0.08 - aleteo)
    for (let pluma = 0; pluma < 4; pluma++) ctx.lineTo(lado * (1.05 + pluma * 0.04), -0.02 - aleteo + pluma * 0.05)
    ctx.quadraticCurveTo(lado * 0.5, 0.1, 0, 0.08)
  }
  ctx.fill(); ctx.fillStyle = '#E9ECE6'; ctx.beginPath(); ctx.arc(0, -0.02, 0.05, 0, Math.PI * 2); ctx.fill(); ctx.restore()
}
