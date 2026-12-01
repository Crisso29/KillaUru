import type { Azar } from './utilidades'

/** Un piso de ramas del pino: dónde está y cuánto mide, para sombrearlo después. */
export interface Piso { yy: number; dy: number; ancho: number }
export interface Forma { trazo: Path2D; pisos: Piso[] }
type Punto = [number, number]

/**
 * Silueta del pino en pisos: cada rama es un abanico caído con puntas blandas (curvas por los puntos medios, sin
 * dientes de sierra). Los pinos grandes llevan más pisos y más puntas.
 */
export function formaPino(x: number, y: number, alto: number, ancho: number, az: Azar, detalle: boolean): Forma {
  const trazo = new Path2D(), base = y - alto * 0.12, cima = y - alto, total = detalle ? 24 + Math.floor(az() * 6) : 12
  const dy = (base - cima) / total, pisos: Piso[] = []
  trazo.moveTo(x - ancho * 0.03, base + dy * 0.3); trazo.lineTo(x, cima - dy * 0.4); trazo.lineTo(x + ancho * 0.03, base + dy * 0.3); trazo.closePath()
  for (let i = 0; i < total; i++) {
    const avance = i / total, yy = base - dy * i
    for (const lado of [-1, 1]) rama(trazo, puntosRama({ x, yy, dy, avance, ancho, lado, detalle }, az))
    pisos.push({ yy, dy, ancho: ancho * (1 - avance) })
  }
  return { trazo, pisos }
}

interface Rama { x: number; yy: number; dy: number; avance: number; ancho: number; lado: number; detalle: boolean }

function puntosRama(rm: Rama, az: Azar): Punto[] {
  const { x, yy, dy, lado } = rm
  const largo = rm.ancho * 0.5 * (1 - rm.avance) ** 1.05 * (0.65 + az() * 0.55) + rm.ancho * 0.03, caida = dy * (0.5 + az() * 0.7) + largo * 0.12
  const puntas = rm.detalle ? 3 + Math.floor(az() * 3) : 2, puntos: Punto[] = [[x, yy - dy * 0.7]]
  for (let pu = 1; pu <= puntas; pu++) { // borde de arriba con puntas
    const uu = pu / puntas, bx = x + lado * largo * uu, by = yy - dy * 0.7 + (caida + dy * 0.4) * uu * uu
    puntos.push([bx - (lado * largo * 0.12) / puntas, by - dy * (0.12 + az() * 0.12)], [bx, by + dy * (0.05 + az() * 0.1)])
  }
  puntos.push([x + lado * largo * 0.55, yy + caida * 0.55 + dy * 0.35], [x, yy + dy * 0.45]) // borde de abajo, de vuelta al tronco
  return lado < 0 ? puntos.reverse() : puntos // misma orientación a ambos lados: el relleno no se anula
}

function rama(trazo: Path2D, puntos: Punto[]): void {
  const primero = puntos[0], ultimo = puntos[puntos.length - 1]
  if (!primero || !ultimo) return
  trazo.moveTo(...primero)
  for (let pu = 1; pu < puntos.length - 1; pu++) {
    const actual = puntos[pu], siguiente = puntos[pu + 1]
    if (actual && siguiente) trazo.quadraticCurveTo(actual[0], actual[1], (actual[0] + siguiente[0]) / 2, (actual[1] + siguiente[1]) / 2)
  }
  trazo.lineTo(...ultimo); trazo.closePath()
}

/** Copa redonda en grumos (solo en el bosque lejano, para variar). */
export function formaFrondoso(x: number, y: number, alto: number, ancho: number, az: Azar): Forma {
  const trazo = new Path2D(), cy = y - alto * 0.66, rx = ancho * 0.42, ry = alto * 0.3
  trazo.ellipse(x, cy, rx * 0.85, ry * 0.85, 0, 0, Math.PI * 2)
  for (let i = 0; i < 16; i++) {
    const ang = (i / 16) * Math.PI * 2 + az() * 0.3, radio = Math.min(rx, ry) * (0.24 + az() * 0.14)
    const px = x + Math.cos(ang) * rx * 0.82, py = cy + Math.sin(ang) * ry * 0.82 * (Math.sin(ang) > 0 ? 0.7 : 1)
    trazo.moveTo(px + radio, py); trazo.arc(px, py, radio, 0, Math.PI * 2)
  }
  return { trazo, pisos: [] }
}
