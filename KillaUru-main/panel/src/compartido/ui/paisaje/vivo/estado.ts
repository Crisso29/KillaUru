import { PALETAS, type Modo, type Paleta } from './paletas'

/**
 * Cámara y medidas del fondo vivo. El mundo está en metros: la vía mide 7 m y el auto va por el carril derecho. La
 * cámara mira la carretera desde atrás; lo lejano converge en el punto de fuga, a la derecha de la tarjeta de acceso,
 * y la luna queda a la izquierda, así la tarjeta del centro no tapa lo importante. Hay un solo fondo por página, por
 * eso el estado es un objeto del módulo.
 */
export const ANCHO_VIA = 7
export const CARRIL = 1.75
export const Z_FINAL = 75

export interface Camara { altura: number; focal: number; horizonte: number; fuga: number }
export interface Escena { ancho: number; alto: number; dpr: number; modo: Modo; paleta: Paleta; cam: Camara }

export const esc: Escena = {
  ancho: 0, alto: 0, dpr: 1, modo: 'noche', paleta: PALETAS.noche, cam: { altura: 2.4, focal: 0, horizonte: 0, fuga: 0 },
}

export function ajustarEscena(ancho: number, alto: number, dpr: number, modo: Modo): void {
  Object.assign(esc, { ancho, alto, dpr, modo, paleta: PALETAS[modo] })
  esc.cam.focal = alto * 1.05; esc.cam.horizonte = alto * 0.6; esc.cam.fuga = ancho * 0.79
}

/**
 * Encuadre 16:9 que cubre la pantalla, recortando lo que sobra por igual a cada lado (como `object-fit: cover`). La
 * foto quieta usa el mismo, así la animación cae justo encima de la foto, sin saltos.
 */
export function marco(ancho: number, alto: number): { ancho: number; alto: number } {
  return ancho / alto > 16 / 9 ? { ancho, alto: Math.round((ancho * 9) / 16) } : { ancho: Math.round((alto * 16) / 9), alto }
}

/** Cambia de modo un momento (para pintar las capas del otro tema) y lo devuelve al terminar. */
export function conModo<T>(modo: Modo, pintar: () => T): T {
  const antes = esc.modo
  Object.assign(esc, { modo, paleta: PALETAS[modo] })
  try { return pintar() } finally { Object.assign(esc, { modo: antes, paleta: PALETAS[antes] }) }
}

export const esDia = (): boolean => esc.modo === 'dia'

/** Eje de la vía a `prof` metros: una S suave que se pierde en el valle. */
export const centro = (prof: number): number => -2.4 + 4.2 * Math.sin((prof - 4) * 0.05) + 2.2 * Math.sin((prof - 4) * 0.021)

/** Del mundo (x lateral, altura sobre el suelo, prof hacia adelante) a la pantalla. */
export function proy(x: number, altura: number, prof: number): [number, number] {
  const { cam } = esc
  return [cam.fuga + (x / prof) * cam.focal, cam.horizonte + ((cam.altura - altura) / prof) * cam.focal]
}

/** Perspectiva aérea: 0 cerca, tiende a 1 a lo lejos. */
export const niebla = (prof: number): number => 1 - Math.exp(-prof / 42)

/** La luna (o el sol): a la izquierda, arriba, fuera de la tarjeta. */
export function astro(): { x: number; y: number; radio: number } {
  return { x: esc.ancho * 0.15, y: esc.alto * 0.13, radio: Math.max(26, esc.alto * 0.042) }
}

/** Baches del carril del auto: al pasar, la app «los detecta» (anillo ocre y una sacudida). */
export const BACHES = [
  { z: 13, x: CARRIL - 0.25, radio: 0.42 }, { z: 24, x: CARRIL + 0.3, radio: 0.5 },
  { z: 39, x: CARRIL - 0.1, radio: 0.55 }, { z: 57, x: CARRIL + 0.2, radio: 0.62 },
] as const
