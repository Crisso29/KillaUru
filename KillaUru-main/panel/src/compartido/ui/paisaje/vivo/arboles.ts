import { astro, centro, esDia, esc, niebla, proy } from './estado'
import { formaFrondoso, formaPino, type Forma } from './formas'
import { azar, contexto, lienzoNuevo, mezcla, rgba, type Azar, type Imagen } from './utilidades'

export type TipoArbol = 'pino' | 'frondoso'

/** Árbol ya pintado en su propio lienzo, listo para dibujarse cada cuadro (y mecerse con el viento). */
export interface ArbolListo { z: number; img: Imagen; x: number; y: number; ancho: number; alto: number; base: number; fase: number; vaiven: number }

interface Pintura { x: number; y: number; alto: number; ancho: number; bruma: number; luz: string; sombra: string; az: Azar }

/** Pinta un árbol con su pie en (x, y); `bruma` lo funde con la niebla según la distancia. */
export function arbol(ctx: CanvasRenderingContext2D, x: number, y: number, alto: number, tipo: TipoArbol, semilla: number, bruma: number): void {
  const az = azar(semilla), ancho = alto * (tipo === 'pino' ? 0.42 : 0.7), pal = esc.paleta
  const pt: Pintura = { x, y, alto, ancho, bruma, luz: mezcla(pal.luzArbol, pal.niebla, bruma), sombra: mezcla(pal.sombraArbol, pal.niebla, bruma), az }
  pieYTronco(ctx, pt, tipo)
  const detalle = alto > 40, forma = tipo === 'pino' ? formaPino(x, y, alto, ancho, az, detalle) : formaFrondoso(x, y, alto, ancho, az)
  ctx.fillStyle = pt.luz; ctx.fill(forma.trazo)
  ctx.save(); ctx.clip(forma.trazo)
  ctx.save(); ctx.translate(ancho * (tipo === 'pino' ? 0.09 : 0.14), alto * (tipo === 'pino' ? -0.01 : 0.05))
  ctx.fillStyle = pt.sombra; ctx.fill(forma.trazo); ctx.restore()
  if (detalle && tipo === 'pino') agujas(ctx, pt)
  if (tipo === 'pino' && alto > 14) volumenPorPisos(ctx, pt, forma)
  if (tipo === 'frondoso') grumosDeLuz(ctx, pt)
  luzYOclusion(ctx, pt)
  ctx.restore()
}

function pieYTronco(ctx: CanvasRenderingContext2D, pt: Pintura, tipo: TipoArbol): void {
  const { x, y, alto, ancho, bruma } = pt
  ctx.fillStyle = rgba('#000000', 0.28 * (1 - bruma)); ctx.beginPath()
  ctx.ellipse(x + ancho * 0.12, y, ancho * 0.42, Math.max(0.6, ancho * 0.05), 0, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = mezcla(esc.paleta.tronco, esc.paleta.niebla, bruma)
  if (tipo === 'pino') { ctx.fillRect(x - ancho * 0.035, y - alto * 0.2, ancho * 0.07, alto * 0.2); return }
  ctx.beginPath(); ctx.moveTo(x - ancho * 0.05, y); ctx.lineTo(x - ancho * 0.02, y - alto * 0.55); ctx.lineTo(x + ancho * 0.02, y - alto * 0.55)
  ctx.lineTo(x + ancho * 0.05, y); ctx.fill()
}

/** Agujas: trazos cortos claros y oscuros que rompen la silueta plana. */
function agujas(ctx: CanvasRenderingContext2D, pt: Pintura): void {
  const { x, y, alto, ancho, az } = pt, total = Math.min(900, alto * 2.2)
  ctx.lineWidth = Math.max(0.6, alto / 260)
  for (let i = 0; i < total; i++) {
    const avance = az(), yy = y - alto * (0.12 + avance * 0.86), lado = ancho * 0.5 * (1 - avance) * (az() * 2 - 1), largo = alto * (0.008 + az() * 0.012)
    ctx.strokeStyle = az() < 0.55 ? rgba(pt.sombra, 0.55) : rgba(pt.luz, 0.5)
    ctx.beginPath(); ctx.moveTo(x + lado, yy); ctx.lineTo(x + lado + Math.sign(lado || 1) * largo, yy + largo * 0.45); ctx.stroke()
  }
}

/** Sombra en forma de carpa bajo cada piso de ramas, y un brillo arriba del lado del astro. */
function volumenPorPisos(ctx: CanvasRenderingContext2D, pt: Pintura, forma: Forma): void {
  const { x, ancho } = pt, cerca = 1 - pt.bruma, dia = esDia(), cada = forma.pisos.length > 16 ? 2 : 1
  ctx.lineCap = 'round'
  forma.pisos.forEach((piso, i) => {
    if (i % cada || piso.ancho < ancho * 0.08) return
    const mitad = piso.ancho * 0.5, yc = piso.yy - piso.dy * 0.35, yb = piso.yy + piso.dy * (0.9 + mitad / ancho)
    ctx.strokeStyle = rgba('#000000', (dia ? 0.15 : 0.12) * cerca); ctx.lineWidth = piso.dy * cada * 0.75
    ctx.beginPath(); ctx.moveTo(x - mitad, yb); ctx.quadraticCurveTo(x, yc - piso.dy * 0.4, x + mitad, yb); ctx.stroke()
    ctx.strokeStyle = rgba(dia ? '#FFF6D8' : '#8FC9C6', (dia ? 0.12 : 0.07) * cerca); ctx.lineWidth = piso.dy * 0.35
    ctx.beginPath(); ctx.moveTo(x - mitad * 0.9, yb - piso.dy * 1.1)
    ctx.quadraticCurveTo(x - mitad * 0.45, yc - piso.dy * 1.2, x - mitad * 0.05, yc - piso.dy * 0.9); ctx.stroke()
  })
}

function grumosDeLuz(ctx: CanvasRenderingContext2D, pt: Pintura): void {
  ctx.fillStyle = rgba(pt.luz, 0.9)
  for (let i = 0; i < 6; i++) {
    const radio = pt.ancho * (0.07 + pt.az() * 0.07)
    ctx.beginPath(); ctx.arc(pt.x - pt.ancho * (0.05 + pt.az() * 0.25), pt.y - pt.alto * (0.7 + pt.az() * 0.2), radio, 0, Math.PI * 2); ctx.fill()
  }
}

/** Luz de la luna o del sol en el costado izquierdo y menos luz en la base del follaje. */
function luzYOclusion(ctx: CanvasRenderingContext2D, pt: Pintura): void {
  const { x, y, alto, ancho } = pt, cerca = 1 - pt.bruma, dia = esDia(), tono = dia ? '#FFF6D8' : esc.paleta.astro
  const costado = ctx.createLinearGradient(x - ancho * 0.5, 0, x + ancho * 0.05, 0)
  costado.addColorStop(0, rgba(tono, (dia ? 0.3 : 0.2) * cerca)); costado.addColorStop(1, rgba(tono, 0))
  ctx.fillStyle = costado; ctx.fillRect(x - ancho, y - alto * 1.1, ancho * 2, alto * 1.1)
  const base = ctx.createLinearGradient(0, y - alto * 0.5, 0, y)
  base.addColorStop(0, 'rgba(0,0,0,0)'); base.addColorStop(1, rgba('#000000', 0.32 * cerca))
  ctx.fillStyle = base; ctx.fillRect(x - ancho, y - alto * 0.5, ancho * 2, alto * 0.5)
}

/** Bosque lejano (más de 70 m): queda pintado en la capa fija. */
export function arbolesLejanos(ctx: CanvasRenderingContext2D): void {
  const az = azar(91), lista: { x: number; z: number; alto: number; tipo: TipoArbol; semilla: number }[] = []
  for (let i = 0; i < 900; i++) {
    const prof = 70 + az() ** 1.6 * 330, lado = az() < 0.5 ? -1 : 1, x = centro(prof) + lado * (5.5 + az() ** 1.5 * prof * 1.2)
    lista.push({ x, z: prof, alto: 5 + az() * 5, tipo: az() < 0.88 ? 'pino' : 'frondoso', semilla: i + 1000 })
  }
  lista.sort((uno, otro) => otro.z - uno.z).forEach((el) => {
    const [px, py] = proy(el.x, 0, el.z)
    if (px >= -30 && px <= esc.ancho + 30) arbol(ctx, px, py, (el.alto * esc.cam.focal) / el.z, el.tipo, el.semilla, niebla(el.z) * 0.72)
  })
}

/** Pinos cercanos (6 a 70 m), cada uno en su lienzo, ordenados de lejos a cerca. Ninguno tapa la luna. */
export function crearArboles(): ArbolListo[] {
  const az = azar(5), luna = astro(), lista: { x: number; z: number; alto: number; semilla: number }[] = []
  for (let i = 0; i < 190; i++) {
    const prof = 6 + az() ** 1.25 * 64, lado = az() < 0.5 ? -1 : 1
    if (i % 5 === 4) continue // un bosque algo ralo deja ver la cordillera
    const x = centro(prof) + lado * (5.4 + az() ** 1.7 * 26), alto = 5 + az() * 6, escala = esc.cam.focal / prof, [px, py] = proy(x, 0, prof)
    const cima = py - alto * escala, mitad = alto * 0.7 * escala
    if (px + mitad < -10 || px - mitad > esc.ancho + 10) continue
    if (Math.hypot(px - luna.x, Math.max(0, cima - luna.y)) < luna.radio * 3.2 + mitad * 0.5 && cima < luna.y + luna.radio * 3) continue
    lista.push({ x, z: prof, alto, semilla: i + 1 })
  }
  return lista.sort((uno, otro) => otro.z - uno.z).map(aLienzo)
}

function aLienzo(el: { x: number; z: number; alto: number; semilla: number }): ArbolListo {
  const alto = el.alto * (esc.cam.focal / el.z), ancho = alto * 0.8, borde = 4 + alto * 0.04, { dpr } = esc
  const [px, py] = proy(el.x, 0, el.z), arriba = py - alto * 1.08 - borde, visible = Math.max(arriba, -60), altoVisible = py + borde - visible
  const lienzo = lienzoNuevo((ancho + borde * 2) * dpr, altoVisible * dpr), ctx = contexto(lienzo)
  ctx.scale(dpr, dpr); ctx.translate(0, arriba - visible)
  arbol(ctx, ancho / 2 + borde, alto * 1.08 + borde, alto, 'pino', el.semilla, niebla(el.z))
  return { z: el.z, img: lienzo, x: px - ancho / 2 - borde, y: visible, ancho: ancho + borde * 2, alto: altoVisible, base: py,
    fase: el.semilla * 1.7, vaiven: 0.005 + (el.semilla % 7) * 0.0014 }
}
