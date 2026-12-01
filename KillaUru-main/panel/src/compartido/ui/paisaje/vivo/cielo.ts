import { astro, esDia, esc } from './estado'
import { azar, contexto, en, fbm2, lienzoNuevo, mezcla, pixeles, rgb, rgba, ruido2, sat, suave, type Ruido2 } from './utilidades'

/** Cielo fijo: degradado, resplandor del horizonte, vía láctea con estrellas (de noche) y el astro con su halo. */
export function pintarCielo(): HTMLCanvasElement {
  const { ancho, alto, dpr, paleta, cam } = esc, lienzo = lienzoNuevo(ancho * dpr, alto * dpr), ctx = contexto(lienzo)
  ctx.scale(dpr, dpr)
  const fondo = ctx.createLinearGradient(0, 0, 0, cam.horizonte)
  fondo.addColorStop(0, paleta.cieloAlto); fondo.addColorStop(0.55, paleta.cieloMedio); fondo.addColorStop(1, paleta.cieloBajo)
  ctx.fillStyle = fondo; ctx.fillRect(0, 0, ancho, cam.horizonte + 4)
  const brillo = ctx.createRadialGradient(cam.fuga, cam.horizonte, 0, cam.fuga, cam.horizonte, ancho * 0.75)
  brillo.addColorStop(0, rgba(paleta.horizonte, esDia() ? 0.4 : 0.22)); brillo.addColorStop(1, rgba(paleta.horizonte, 0))
  ctx.fillStyle = brillo; ctx.fillRect(0, 0, ancho, cam.horizonte + 4)
  if (!esDia()) { viaLactea(ctx); estrellasFijas(ctx) }
  halo(ctx)
  if (esDia()) sol(ctx); else luna(ctx)
  return lienzo
}

function halo(ctx: CanvasRenderingContext2D): void {
  const { paleta, cam, ancho } = esc, dia = esDia(), { x, y, radio } = astro()
  const amplio = ctx.createRadialGradient(x, y, radio * 0.8, x, y, radio * (dia ? 14 : 10))
  amplio.addColorStop(0, rgba(paleta.halo, dia ? 0.55 : 0.3)); amplio.addColorStop(0.22, rgba(paleta.halo, dia ? 0.18 : 0.09))
  amplio.addColorStop(1, rgba(paleta.halo, 0))
  ctx.fillStyle = amplio; ctx.fillRect(0, 0, ancho, cam.horizonte)
  const corona = ctx.createRadialGradient(x, y, radio * 0.9, x, y, radio * 2.4)
  corona.addColorStop(0, rgba(paleta.halo, dia ? 0.5 : 0.28)); corona.addColorStop(1, rgba(paleta.halo, 0))
  ctx.fillStyle = corona; ctx.beginPath(); ctx.arc(x, y, radio * 2.4, 0, Math.PI * 2); ctx.fill()
}

interface Banda { x0: number; y0: number; dx: number; dy: number; largo: number; nx: number; ny: number; grosor: number }

/** Eje de la vía láctea: cruza el cielo en diagonal, lejos de la luna. */
function banda(): Banda {
  const { ancho, alto, cam } = esc, x0 = ancho * 0.36, y0 = -alto * 0.06, dx = ancho * 1.04 - x0, dy = cam.horizonte * 0.82 - y0
  const largo = Math.hypot(dx, dy)
  return { x0, y0, dx, dy, largo, nx: -dy / largo, ny: dx / largo, grosor: alto * 0.1 }
}

function enBanda(bd: Banda, x: number, y: number, rd?: Ruido2): { peso: number; dist: number } {
  const avance = ((x - bd.x0) * bd.dx + (y - bd.y0) * bd.dy) / (bd.largo * bd.largo)
  const lado = (x - bd.x0) * bd.nx + (y - bd.y0) * bd.ny, ondula = rd ? (rd(avance * 3.5, 7) - 0.5) * bd.grosor * 0.9 : 0
  const dist = (lado - ondula) / bd.grosor
  return { peso: Math.exp(-dist * dist) * suave(-0.1, 0.2, avance) * suave(1.15, 0.75, avance), dist }
}

function viaLactea(ctx: CanvasRenderingContext2D): void {
  const escala = 0.5, an = Math.ceil(esc.ancho * escala), al = Math.ceil(esc.cam.horizonte * escala)
  const px = pixeles(an, al), datos = px.imagen.data, bd = banda(), rd = ruido2(71), rd2 = ruido2(72)
  const frio = rgb('#5F929C'), calido = rgb(esc.paleta.astro)
  for (let j = 0; j < al; j++) for (let i = 0; i < an; i++) {
    const x = (i + 0.5) / escala, y = (j + 0.5) / escala, { peso, dist } = enBanda(bd, x, y, rd)
    if (peso < 0.01) continue
    const nube = fbm2(rd, x / 80, y / 80, 5), polvo = suave(0.5, 0.66, fbm2(rd2, x / 55, y / 38, 4)) * Math.exp(-(((dist + 0.12) / 0.4) ** 2))
    const dens = peso * (0.3 + nube) * (1 - polvo * 0.82) * sat((esc.cam.horizonte * 0.95 - y) / (esc.alto * 0.12))
    const tt = sat(nube * 1.4 - 0.25), of = (j * an + i) * 4
    for (let ca = 0; ca < 3; ca++) datos[of + ca] = en(frio, ca) + (en(calido, ca) - en(frio, ca)) * tt
    datos[of + 3] = sat(dens * 0.5) * 150
  }
  px.ctx.putImageData(px.imagen, 0, 0); ctx.drawImage(px.lienzo, 0, 0, esc.ancho, esc.cam.horizonte)
}

/** Polvo de estrellas, más denso sobre la vía láctea. */
function estrellasFijas(ctx: CanvasRenderingContext2D): void {
  const az = azar(19), bd = banda(), luna = astro(), tonos = ['#F4E7BF', '#CFE3E8', '#F2C9A0']
  let pintadas = 0
  for (let i = 0; i < 12000 && pintadas < 1800; i++) {
    const x = az() * esc.ancho, y = az() ** 1.25 * esc.cam.horizonte * 0.95, { peso } = enBanda(bd, x, y)
    if (az() > 0.2 + 0.8 * peso || Math.hypot(x - luna.x, y - luna.y) < luna.radio * 2.4) continue
    pintadas++
    const tam = 0.45 + az() ** 3 * 1.1, alfa = (0.22 + az() * 0.6) * sat((esc.cam.horizonte * 0.97 - y) / (esc.alto * 0.2)), tono = az()
    ctx.fillStyle = rgba(tonos[tono < 0.7 ? 0 : tono < 0.9 ? 1 : 2] ?? '#F4E7BF', alfa); ctx.fillRect(x, y, tam, tam)
  }
}

/** Disco con mares, cráteres y el borde un poco más oscuro, pintado punto por punto. */
function luna(ctx: CanvasRenderingContext2D): void {
  const { x, y, radio } = astro(), rr = radio * esc.dpr, lado = Math.ceil(rr * 2 + 4), px = pixeles(lado, lado)
  const datos = px.imagen.data, rd = ruido2(31), mitad = lado / 2
  const claro = rgb('#FFFBEA'), base = rgb(esc.paleta.astro), mar = rgb('#A39F88')
  for (let j = 0; j < lado; j++) for (let i = 0; i < lado; i++) {
    const dx = (i + 0.5 - mitad) / rr, dy = (j + 0.5 - mitad) / rr, d2 = dx * dx + dy * dy
    const cubre = d2 > 1.05 ? 0 : sat((1 - Math.sqrt(d2)) * rr + 0.5)
    if (cubre <= 0) continue
    const nz = Math.sqrt(Math.max(0, 1 - d2)), mares = suave(0.47, 0.6, fbm2(rd, dx * 1.5 + 4, dy * 1.5 + 4, 4))
    const crater = fbm2(rd, dx * 9 + 20, dy * 9 + 20, 3), tt = sat(0.45 - dy * 0.25 + dx * 0.1)
    const luz = (0.8 + 0.2 * nz) * (0.93 + 0.16 * (crater - 0.5)), of = (j * lado + i) * 4
    for (let ca = 0; ca < 3; ca++) { let valor = en(base, ca) + (en(claro, ca) - en(base, ca)) * tt; valor += (en(mar, ca) - valor) * mares * 0.5; datos[of + ca] = valor * luz }
    datos[of + 3] = cubre * 255
  }
  px.ctx.putImageData(px.imagen, 0, 0); ctx.drawImage(px.lienzo, x - mitad / esc.dpr, y - mitad / esc.dpr, lado / esc.dpr, lado / esc.dpr)
}

function sol(ctx: CanvasRenderingContext2D): void {
  const { x, y, radio } = astro(), disco = ctx.createRadialGradient(x, y, 0, x, y, radio * 1.5)
  disco.addColorStop(0, '#FFFFFF'); disco.addColorStop(0.55, '#FFFFFF'); disco.addColorStop(0.7, esc.paleta.astro)
  disco.addColorStop(1, rgba(esc.paleta.astro, 0))
  ctx.fillStyle = disco; ctx.beginPath(); ctx.arc(x, y, radio * 1.5, 0, Math.PI * 2); ctx.fill()
}

/** Para las pruebas y las nubes de noche: el tono de luna mezclado con la nieve. */
export const tonoLunaFria = (): string => mezcla(esc.paleta.astro, '#9DBCC4', 0.5)
