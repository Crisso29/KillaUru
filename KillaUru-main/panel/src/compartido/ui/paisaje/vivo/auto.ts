import { CARRIL, centro, esDia, niebla, proy, esc } from './estado'
import { rgba } from './utilidades'

/**
 * El auto deportivo visto desde atrás, pintado con el petróleo de la marca. Se dibuja en metros (`escala` píxeles por
 * metro) con el origen en el suelo, al centro del eje trasero. Lejos se simplifica a silueta y luces.
 */
export function dibujarAutoEn(ctx: CanvasRenderingContext2D, x: number, y: number, escala: number, alfa: number, tiempo: number): void {
  ctx.save(); ctx.globalAlpha = alfa; ctx.translate(x, y); ctx.scale(escala, escala); ctx.lineJoin = 'round'
  llantas(ctx)
  if (escala < 7) {
    ctx.fillStyle = esDia() ? '#1B6E82' : '#0B2A33'; ctx.beginPath(); ctx.roundRect(-0.95, -1.25, 1.9, 1.05, 0.2); ctx.fill()
    luces(ctx, true); ctx.restore(); return
  }
  const { carro, cabina } = carroceria(ctx)
  volumen(ctx, carro, cabina)
  luneta(ctx, tiempo)
  bajos(ctx)
  aleron(ctx)
  luces(ctx, false)
  ctx.restore()
}

function llantas(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.beginPath(); ctx.ellipse(0, 0, 1.12, 0.11, 0, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = 'rgba(0,0,0,.55)'
  for (const lado of [-1, 1]) { ctx.beginPath(); ctx.ellipse(lado * 0.82, 0, 0.2, 0.05, 0, 0, Math.PI * 2); ctx.fill() } // contacto con el piso
  for (const lado of [-1, 1]) {
    const x0 = lado * 0.97 - (lado > 0 ? 0.3 : 0)
    ctx.fillStyle = '#080B0D'; ctx.beginPath(); ctx.roundRect(x0, -0.46, 0.3, 0.46, 0.06); ctx.fill()
    ctx.fillStyle = rgba('#FFFFFF', 0.07); ctx.beginPath(); ctx.roundRect(x0 + (lado < 0 ? 0.02 : 0.2), -0.42, 0.07, 0.38, 0.03); ctx.fill() // flanco
  }
}

function carroceria(ctx: CanvasRenderingContext2D): { carro: Path2D; cabina: Path2D } {
  const carro = new Path2D(), cabina = new Path2D(), noche = !esDia()
  carro.moveTo(-1.02, -0.2); carro.lineTo(1.02, -0.2); carro.bezierCurveTo(1.06, -0.45, 1.04, -0.62, 1.0, -0.72)
  carro.bezierCurveTo(0.96, -0.86, 0.9, -0.9, 0.84, -0.92); carro.lineTo(-0.84, -0.92); carro.bezierCurveTo(-0.9, -0.9, -0.96, -0.86, -1.0, -0.72)
  carro.bezierCurveTo(-1.04, -0.62, -1.06, -0.45, -1.02, -0.2); carro.closePath()
  cabina.moveTo(-0.86, -0.9); cabina.bezierCurveTo(-0.76, -1.12, -0.66, -1.3, -0.56, -1.33); cabina.lineTo(0.56, -1.33)
  cabina.bezierCurveTo(0.66, -1.3, 0.76, -1.12, 0.86, -0.9); cabina.closePath()
  const pintura = ctx.createLinearGradient(0, -1.35, 0, -0.2)
  pintura.addColorStop(0, noche ? '#3E8EA0' : '#9FD3DB'); pintura.addColorStop(noche ? 0.35 : 0.3, noche ? '#145767' : '#1B7489')
  pintura.addColorStop(1, noche ? '#06222A' : '#0A3A47')
  ctx.fillStyle = pintura; ctx.fill(cabina); ctx.fill(carro)
  return { carro, cabina }
}

/** Luz y sombra sobre la pintura: el lado del astro más claro, la tapa refleja el cielo, pliegues y bajos en sombra. */
function volumen(ctx: CanvasRenderingContext2D, carro: Path2D, cabina: Path2D): void {
  const noche = !esDia(), lateral = ctx.createLinearGradient(-1.05, 0, 1.05, 0)
  lateral.addColorStop(0, rgba('#FFFFFF', noche ? 0.1 : 0.16)); lateral.addColorStop(0.3, 'rgba(255,255,255,0)')
  lateral.addColorStop(0.75, 'rgba(0,0,0,0)'); lateral.addColorStop(1, 'rgba(0,0,0,.28)')
  ctx.fillStyle = lateral; ctx.fill(carro)
  const parantes = ctx.createLinearGradient(-0.86, 0, 0.86, 0)
  parantes.addColorStop(0, 'rgba(0,0,0,.05)'); parantes.addColorStop(0.25, 'rgba(255,255,255,.06)'); parantes.addColorStop(0.75, 'rgba(0,0,0,0)')
  parantes.addColorStop(1, 'rgba(0,0,0,.3)')
  ctx.fillStyle = parantes; ctx.fill(cabina)
  ctx.save(); ctx.clip(carro)
  franja(ctx, -0.93, 0.13, rgba(noche ? '#6FB0BF' : '#EAF6F7', noche ? 0.38 : 0.55), 'rgba(255,255,255,0)')
  franja(ctx, -0.66, 0.1, 'rgba(0,0,0,.32)', 'rgba(0,0,0,0)')
  franja(ctx, -0.42, 0.22, 'rgba(0,0,0,0)', 'rgba(0,0,0,.4)')
  const guardabarros = ctx.createRadialGradient(-0.86, -0.5, 0, -0.86, -0.5, 0.32)
  guardabarros.addColorStop(0, rgba('#FFFFFF', noche ? 0.14 : 0.22)); guardabarros.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = guardabarros; ctx.fillRect(-1.2, -0.85, 0.7, 0.7); ctx.restore()
}

function franja(ctx: CanvasRenderingContext2D, arriba: number, alto: number, desde: string, hasta: string): void {
  const grad = ctx.createLinearGradient(0, arriba, 0, arriba + alto)
  grad.addColorStop(0, desde); grad.addColorStop(1, hasta)
  ctx.fillStyle = grad; ctx.fillRect(-1.1, arriba, 2.2, alto)
}

/** Luneta trasera con un reflejo que corre despacio. */
function luneta(ctx: CanvasRenderingContext2D, tiempo: number): void {
  const noche = !esDia(), vidrio = new Path2D()
  vidrio.moveTo(-0.72, -0.95); vidrio.bezierCurveTo(-0.64, -1.12, -0.58, -1.24, -0.5, -1.27); vidrio.lineTo(0.5, -1.27)
  vidrio.bezierCurveTo(0.58, -1.24, 0.64, -1.12, 0.72, -0.95); vidrio.closePath()
  const tinte = ctx.createLinearGradient(0, -1.27, 0, -0.95)
  tinte.addColorStop(0, noche ? '#2D4E57' : '#8FB6C0'); tinte.addColorStop(1, noche ? '#0A161A' : '#1E3A42')
  ctx.fillStyle = tinte; ctx.fill(vidrio)
  ctx.save(); ctx.clip(vidrio); ctx.fillStyle = rgba('#FFFFFF', noche ? 0.12 : 0.35)
  const paso = ((tiempo * 0.15) % 1.6) - 0.8
  ctx.beginPath(); ctx.moveTo(paso - 0.1, -1.3); ctx.lineTo(paso + 0.12, -1.3); ctx.lineTo(paso - 0.05, -0.9); ctx.lineTo(paso - 0.27, -0.9); ctx.fill(); ctx.restore()
  ctx.strokeStyle = rgba('#FFFFFF', noche ? 0.22 : 0.5); ctx.lineWidth = 0.02
  ctx.beginPath(); ctx.moveTo(-0.54, -1.33); ctx.lineTo(0.54, -1.33); ctx.stroke()
  ctx.beginPath(); ctx.moveTo(-0.98, -0.66); ctx.bezierCurveTo(-0.5, -0.7, 0.5, -0.7, 0.98, -0.66); ctx.stroke()
}

/** Difusor, escapes, placa y el panel oscuro donde van las luces. */
function bajos(ctx: CanvasRenderingContext2D): void {
  const noche = !esDia()
  ctx.fillStyle = '#05090B'; ctx.beginPath(); ctx.roundRect(-0.7, -0.36, 1.4, 0.16, 0.04); ctx.fill()
  ctx.strokeStyle = '#1A2328'; ctx.lineWidth = 0.02
  for (let aleta = -3; aleta <= 3; aleta++) { ctx.beginPath(); ctx.moveTo(aleta * 0.16, -0.36); ctx.lineTo(aleta * 0.16, -0.21); ctx.stroke() }
  for (const ex of [-0.5, 0.5]) {
    ctx.fillStyle = '#20272B'; ctx.beginPath(); ctx.arc(ex, -0.29, 0.07, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = '#050708'; ctx.beginPath(); ctx.arc(ex, -0.29, 0.045, 0, Math.PI * 2); ctx.fill()
  }
  ctx.fillStyle = noche ? '#C9C6B6' : '#ECE8DA'; ctx.beginPath(); ctx.roundRect(-0.22, -0.55, 0.44, 0.13, 0.02); ctx.fill()
  ctx.fillStyle = 'rgba(15,30,36,.7)'; ctx.fillRect(-0.15, -0.505, 0.3, 0.035)
  ctx.fillStyle = 'rgba(8,14,17,.88)'; ctx.beginPath(); ctx.roundRect(-0.86, -0.83, 1.72, 0.18, 0.05); ctx.fill()
  ctx.strokeStyle = rgba('#FFFFFF', noche ? 0.1 : 0.18); ctx.lineWidth = 0.012; ctx.beginPath(); ctx.moveTo(-0.84, -0.83); ctx.lineTo(0.84, -0.83); ctx.stroke()
}

function aleron(ctx: CanvasRenderingContext2D): void {
  const noche = !esDia()
  ctx.fillStyle = '#0B1216'
  for (const sx of [-0.48, 0.48]) ctx.fillRect(sx - 0.025, -1.04, 0.05, 0.14)
  ctx.beginPath(); ctx.roundRect(-0.95, -1.09, 1.9, 0.06, 0.02); ctx.fill()
  ctx.fillRect(-0.97, -1.13, 0.04, 0.12); ctx.fillRect(0.93, -1.13, 0.04, 0.12)
  ctx.fillStyle = rgba('#FFFFFF', noche ? 0.16 : 0.3); ctx.fillRect(-0.93, -1.09, 1.86, 0.012)
  ctx.fillStyle = noche ? '#0E3D49' : '#16677A'
  for (const lado of [-1, 1]) { ctx.beginPath(); ctx.ellipse(lado, -1.0, 0.07, 0.045, 0, 0, Math.PI * 2); ctx.fill() } // espejos
}

/** Cuatro luces traseras redondas; de noche brillan en rojo. */
function luces(ctx: CanvasRenderingContext2D, simple: boolean): void {
  const noche = !esDia(), centros = simple ? [-0.7, 0.7] : [-0.72, -0.5, 0.5, 0.72]
  if (noche) {
    ctx.globalCompositeOperation = 'lighter'
    for (const cx of centros) {
      const brillo = ctx.createRadialGradient(cx, -0.74, 0, cx, -0.74, simple ? 0.9 : 0.55)
      brillo.addColorStop(0, 'rgba(255,90,100,.55)'); brillo.addColorStop(1, 'rgba(255,60,80,0)'); ctx.fillStyle = brillo; ctx.fillRect(cx - 1, -1.8, 2, 2)
    }
    ctx.globalCompositeOperation = 'source-over'
  }
  for (const cx of centros) {
    ctx.fillStyle = noche ? '#FF8A92' : '#B8323F'; ctx.beginPath(); ctx.arc(cx, -0.74, 0.085, 0, Math.PI * 2); ctx.fill()
    if (!simple) { ctx.fillStyle = noche ? '#FFE3E5' : 'rgba(255,255,255,.45)'; ctx.beginPath(); ctx.arc(cx - 0.02, -0.76, 0.035, 0, Math.PI * 2); ctx.fill() }
  }
}

/** Los faros alumbran la pista hacia adelante (de noche). */
export function haces(ctx: CanvasRenderingContext2D, zAuto: number): void {
  ctx.save(); ctx.globalCompositeOperation = 'lighter'
  for (let z0 = zAuto + 0.4; z0 + 0.8 < zAuto + 26; z0 += 0.8) {
    const z1 = z0 + 0.8, uu = (z0 - zAuto) / 26, abre0 = 0.4 + uu * 3.6, abre1 = 0.4 + ((z1 - zAuto) / 26) * 3.6
    const c0 = centro(z0) + CARRIL, c1 = centro(z1) + CARRIL
    const esquinas = [proy(c0 - abre0, 0, z0), proy(c0 + abre0, 0, z0), proy(c1 + abre1, 0, z1), proy(c1 - abre1, 0, z1)]
    ctx.fillStyle = `rgba(232,244,238,${0.5 * (1 - uu) ** 1.3 * (1 - niebla(z0))})`; ctx.beginPath()
    esquinas.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fill()
  }
  const [x, y] = proy(centro(zAuto + 1) + CARRIL, 1, zAuto + 1), radio = (esc.cam.focal / zAuto) * 2.2
  const halo = ctx.createRadialGradient(x, y, 0, x, y, radio)
  halo.addColorStop(0, 'rgba(235,245,240,.2)'); halo.addColorStop(1, 'rgba(235,245,240,0)')
  ctx.fillStyle = halo; ctx.fillRect(x - radio, y - radio, radio * 2, radio * 2); ctx.restore()
}
