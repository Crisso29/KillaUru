import { ANCHO_VIA, BACHES, CARRIL, centro, esc, niebla, proy } from './estado'
import { azar, mezcla, pixeles, rgba, type Azar } from './utilidades'

/** Suelo con pasto en matas finas (más pequeñas a lo lejos), dejando libre la vía y sus bermas. */
export function pintarSuelo(ctx: CanvasRenderingContext2D): void {
  const { ancho, alto, cam, paleta } = esc, az = azar(77), fondo = ctx.createLinearGradient(0, cam.horizonte, 0, alto)
  fondo.addColorStop(0, paleta.sueloLejos); fondo.addColorStop(0.18, mezcla(paleta.suelo, paleta.sueloLejos, 0.45)); fondo.addColorStop(1, paleta.suelo)
  ctx.fillStyle = fondo; ctx.fillRect(0, cam.horizonte - 1, ancho, alto - cam.horizonte + 1)
  for (let i = 0; i < 4200; i++) {
    const prof = 1 / (1 / 3 - az() * (1 / 3 - 1 / 160)), x = (az() - 0.5) * prof * 2.6 * (ancho / cam.focal)
    if (Math.abs(x - centro(prof)) < ANCHO_VIA / 2 + 1.4) continue
    const [px, py] = proy(x, 0, prof)
    if (px < -20 || px > ancho + 20 || py > alto + 10) continue
    ctx.fillStyle = rgba(mezcla(paleta.pasto[i % 4] ?? paleta.suelo, paleta.sueloLejos, niebla(prof) * 1.1), 0.72)
    mata(ctx, px, py, (0.25 + az() * 0.35) * (cam.focal / prof), az)
  }
}

function mata(ctx: CanvasRenderingContext2D, px: number, py: number, tam: number, az: Azar): void {
  ctx.beginPath()
  for (let hoja = 0; hoja < 5; hoja++) {
    const dx = (hoja - 2) * tam * 0.18, inclina = (hoja - 2) * tam * 0.22 + (az() - 0.5) * tam * 0.2, largo = tam * (0.7 + az() * 0.6)
    ctx.moveTo(px + dx - tam * 0.05, py); ctx.quadraticCurveTo(px + dx, py - largo * 0.6, px + dx + inclina, py - largo); ctx.lineTo(px + dx + tam * 0.05, py)
  }
  ctx.fill()
}

/** Un tramo de la vía entre z0 y z1, de `izq` a `der` metros del eje. */
export function tramo(ctx: CanvasRenderingContext2D, z0: number, z1: number, izq: number, der: number, relleno: string): void {
  const c0 = centro(z0), c1 = centro(z1)
  const esquinas = [proy(c0 + izq, 0, z0), proy(c0 + der, 0, z0), proy(c1 + der, 0, z1), proy(c1 + izq, 0, z1)]
  ctx.fillStyle = relleno; ctx.beginPath()
  esquinas.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
  ctx.closePath(); ctx.fill()
}

/** La carretera entera: viene de abajo, hace la curva y se pierde en el valle, sin cortarse. */
export function pintarCarretera(ctx: CanvasRenderingContext2D): void {
  const { paleta } = esc, mitad = ANCHO_VIA / 2, pasos: number[] = []
  for (let prof = 2; prof < 420; prof *= 1.025) pasos.push(prof)
  for (let i = pasos.length - 2; i >= 0; i--) {
    const z0 = pasos[i] ?? 2, z1 = (pasos[i + 1] ?? z0) * 1.004, bruma = niebla(z0), huella = rgba(mezcla(paleta.asfalto, '#000000', 0.35), 0.35 * (1 - bruma))
    tramo(ctx, z0, z1, -mitad - 1.3, mitad + 1.3, mezcla(paleta.berma, paleta.sueloLejos, bruma))
    tramo(ctx, z0, z1, -mitad, mitad, mezcla(paleta.asfalto, paleta.niebla, bruma * 0.9))
    tramo(ctx, z0, z1, CARRIL - 0.55, CARRIL + 0.55, huella); tramo(ctx, z0, z1, -CARRIL - 0.55, -CARRIL + 0.55, huella)
    const borde = rgba(mezcla(paleta.borde, paleta.niebla, bruma), 0.75)
    tramo(ctx, z0, z1, -mitad + 0.2, -mitad + 0.32, borde); tramo(ctx, z0, z1, mitad - 0.32, mitad - 0.2, borde)
  }
  lineaCentral(ctx)
}

function lineaCentral(ctx: CanvasRenderingContext2D): void {
  for (let raya = 0; raya < 400; raya += 9) {
    const pasos: number[] = []
    for (let prof = Math.max(2, raya); prof < raya + 4.5; prof += 0.5) pasos.push(prof)
    for (let i = pasos.length - 2; i >= 0; i--) {
      const z0 = pasos[i] ?? 2
      tramo(ctx, z0, (pasos[i + 1] ?? z0) * 1.002, -0.07, 0.07, mezcla(esc.paleta.linea, esc.paleta.niebla, niebla(z0)))
    }
  }
}

/** Baches con borde irregular, pared en sombra y grietas: los que el auto «detecta» al pasar. */
export function pintarBaches(ctx: CanvasRenderingContext2D): void {
  BACHES.forEach((bache, numero) => {
    const az = azar(300 + numero), bruma = niebla(bache.z), cx = centro(bache.z) + bache.x, forma = new Path2D()
    for (let i = 0; i < 18; i++) {
      const ang = (i / 18) * Math.PI * 2, rr = bache.radio * (0.75 + az() * 0.45)
      const [x, y] = proy(cx + Math.cos(ang) * rr * 1.25, 0, bache.z + Math.sin(ang) * rr * 0.9)
      if (i) forma.lineTo(x, y); else forma.moveTo(x, y)
    }
    forma.closePath()
    paredBache(ctx, forma, bache, bruma)
    grietas(ctx, az, cx, bache, bruma)
  })
}

function paredBache(ctx: CanvasRenderingContext2D, forma: Path2D, bache: (typeof BACHES)[number], bruma: number): void {
  const { paleta, cam } = esc, hondo = (cam.focal * cam.altura * bache.radio * 1.8) / (bache.z * bache.z)
  ctx.fillStyle = mezcla(mezcla(paleta.berma, paleta.asfalto, 0.4), paleta.niebla, bruma * 0.9); ctx.fill(forma)
  ctx.save(); ctx.clip(forma); ctx.translate(0, hondo * 0.35)
  ctx.fillStyle = mezcla(mezcla(paleta.asfalto, '#000000', 0.5), paleta.niebla, bruma * 0.9); ctx.fill(forma); ctx.restore()
}

function grietas(ctx: CanvasRenderingContext2D, az: Azar, cx: number, bache: (typeof BACHES)[number], bruma: number): void {
  ctx.strokeStyle = rgba(mezcla(esc.paleta.asfalto, '#000000', 0.4), 0.7 * (1 - bruma)); ctx.lineWidth = Math.max(0.5, (esc.cam.focal / bache.z) * 0.012)
  for (let i = 0; i < 4; i++) {
    const ang = az() * Math.PI * 2
    let x = cx + Math.cos(ang) * bache.radio, prof = bache.z + Math.sin(ang) * bache.radio * 0.8
    ctx.beginPath(); ctx.moveTo(...proy(x, 0, prof))
    for (let tramoGrieta = 0; tramoGrieta < 4; tramoGrieta++) {
      x += Math.cos(ang + (az() - 0.5)) * 0.25; prof += Math.sin(ang + (az() - 0.5)) * 0.2; ctx.lineTo(...proy(x, 0, prof))
    }
    ctx.stroke()
  }
}

/** Caseríos lejanos en el valle, solo de noche. */
export function lucesPueblo(ctx: CanvasRenderingContext2D): void {
  const az = azar(808)
  for (let i = 0; i < 46; i++) {
    const prof = 160 + az() * 240, x = centro(prof) + (az() < 0.5 ? -1 : 1) * (9 + az() ** 1.3 * 70), [px, py] = proy(x, 0, prof)
    const tono = az() < 0.7 ? '#F2B66E' : '#F6D77A', tam = 0.7 + az() * 0.9
    if (px < 0 || px > esc.ancho) continue
    const brillo = ctx.createRadialGradient(px, py - tam, 0, px, py - tam, tam * 5)
    brillo.addColorStop(0, rgba(tono, 0.45)); brillo.addColorStop(1, rgba(tono, 0))
    ctx.fillStyle = brillo; ctx.fillRect(px - tam * 5, py - tam * 6, tam * 10, tam * 10)
    ctx.fillStyle = rgba('#FFE9C2', 0.9); ctx.fillRect(px - tam / 2, py - tam * 1.4, tam, tam)
  }
}

/** Ruido gris que se repite: textura del asfalto y grano de película. */
export function texturaGrano(semilla: number, tam = 192): HTMLCanvasElement {
  const px = pixeles(tam, tam), az = azar(semilla), datos = px.imagen.data
  for (let i = 0; i < datos.length; i += 4) { const gris = az() * 255; datos[i] = gris; datos[i + 1] = gris; datos[i + 2] = gris; datos[i + 3] = 255 }
  px.ctx.putImageData(px.imagen, 0, 0)
  return px.lienzo
}

export function neblina(ctx: CanvasRenderingContext2D, y: number, alto: number, alfa: number): void {
  const capa = ctx.createLinearGradient(0, y - alto, 0, y + alto)
  capa.addColorStop(0, rgba(esc.paleta.niebla, 0)); capa.addColorStop(0.5, rgba(esc.paleta.niebla, alfa)); capa.addColorStop(1, rgba(esc.paleta.niebla, 0))
  ctx.fillStyle = capa; ctx.fillRect(0, y - alto, esc.ancho, alto * 2)
}
