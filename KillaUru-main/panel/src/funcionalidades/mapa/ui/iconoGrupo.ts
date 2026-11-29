// T110 — ícono de un grupo de anomalías (FR-056): círculo del color de su severidad más alta, borde de superficie y
// la cantidad en el centro. Se dibuja en canvas para no depender de las fuentes de texto del estilo (el de respaldo no tiene).
import type { ClaveGrupo } from '../modelo/grupos'
import { colorSeveridad, superficie, token, RELACION_PIXELES } from './iconos'

const BORDE = 3

/** Más anomalías, círculo más grande: 18, 21 o 24 px de radio según los caracteres de la cantidad. */
function radio(cantidad: string): number {
  return 15 + Math.min(cantidad.length, 3) * 3
}

function lienzo(lado: number): CanvasRenderingContext2D {
  const canvas = document.createElement('canvas')
  canvas.width = lado * RELACION_PIXELES
  canvas.height = lado * RELACION_PIXELES
  const ctx = canvas.getContext('2d')!
  ctx.scale(RELACION_PIXELES, RELACION_PIXELES)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  return ctx
}

export function dibujarGrupo({ severidad, cantidad }: ClaveGrupo): ImageData {
  const radioPx = radio(cantidad)
  const centro = radioPx + BORDE
  const ctx = lienzo(centro * 2)
  ctx.beginPath()
  ctx.arc(centro, centro, radioPx, 0, Math.PI * 2)
  ctx.fillStyle = colorSeveridad(severidad)
  ctx.fill()
  ctx.lineWidth = BORDE
  ctx.strokeStyle = superficie()
  ctx.stroke()
  // Mismo contraste AA que el número de los íconos sueltos (FR-023)
  ctx.fillStyle = severidad <= 3 ? token('--on-s13', '#121829') : token('--on-s45', '#FFFFFF')
  ctx.font = 'bold 13px Overpass, sans-serif'
  ctx.fillText(cantidad, centro, centro + 1)
  return ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height)
}
