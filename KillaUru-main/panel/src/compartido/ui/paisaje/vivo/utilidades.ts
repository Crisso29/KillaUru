// Ayudas de pintura del fondo vivo: azar con semilla, colores y ruido. Todo es determinista: el paisaje no cambia
// entre visitas (salvo el grano de película, que se mueve a propósito).

export type Azar = () => number
export type Rgb = [number, number, number]
export type Ruido1 = (x: number) => number
export type Ruido2 = (x: number, y: number, mascara?: number) => number

/** Números al azar repetibles (mulberry32): la misma semilla dibuja el mismo bosque. */
export function azar(semilla: number): Azar {
  let estado = semilla >>> 0
  return () => {
    estado = (estado + 0x6d2b79f5) >>> 0
    let mezclado = estado
    mezclado = Math.imul(mezclado ^ (mezclado >>> 15), mezclado | 1)
    mezclado ^= mezclado + Math.imul(mezclado ^ (mezclado >>> 7), mezclado | 61)
    return ((mezclado ^ (mezclado >>> 14)) >>> 0) / 4294967296
  }
}

export function rgb(hex: string): Rgb {
  const valor = parseInt(hex.slice(1), 16)
  return [(valor >> 16) & 255, (valor >> 8) & 255, valor & 255]
}

export function rgba(hex: string, alfa: number): string {
  const [rojo, verde, azul] = rgb(hex)
  return `rgba(${rojo},${verde},${azul},${alfa})`
}

/** Color intermedio entre dos colores hex; `peso` 0 da el primero y 1 el segundo. */
export function mezcla(desde: string, hacia: string, peso: number): string {
  const inicio = rgb(desde), fin = rgb(hacia), tt = sat(peso)
  return '#' + inicio.map((canal, i) => Math.round(canal + (en(fin, i) - canal) * tt).toString(16).padStart(2, '0')).join('')
}

export const sat = (x: number): number => (x < 0 ? 0 : x > 1 ? 1 : x)

/** Transición suave (smoothstep) de 0 a 1 entre `desde` y `hasta`. */
export function suave(desde: number, hasta: number, x: number): number {
  const tt = sat((x - desde) / (hasta - desde))
  return tt * tt * (3 - 2 * tt)
}

/** Lectura segura de listas y arreglos tipados (TypeScript estricto no da por hecho que el índice existe). */
export const en = (lista: ArrayLike<number>, i: number): number => lista[i] ?? 0

export function ruido(az: Azar): Ruido1 {
  const valores = Array.from({ length: 512 }, az)
  return (x) => {
    const base = Math.floor(x), frac = x - base, curva = frac * frac * (3 - 2 * frac)
    return en(valores, base & 511) * (1 - curva) + en(valores, (base + 1) & 511) * curva
  }
}

export function fbm(rd: Ruido1, x: number, octavas: number): number {
  let suma = 0, amp = 0.5, frec = 1
  for (let oc = 0; oc < octavas; oc++) { suma += amp * rd(x * frec); amp *= 0.5; frec *= 2.07 }
  return suma
}

/** Ruido de crestas: picos afilados como los de la cordillera. */
export function crestas(rd: Ruido1, x: number, octavas: number): number {
  let suma = 0, amp = 0.55, frec = 1
  for (let oc = 0; oc < octavas; oc++) { suma += amp * (1 - Math.abs(2 * rd(x * frec) - 1)) ** 2; amp *= 0.48; frec *= 2.1 }
  return suma
}

/** Ruido de valor 2D; la máscara permite texturas que se repiten sin costura. */
export function ruido2(semilla: number): Ruido2 {
  const az = azar(semilla), valores = new Float32Array(256), perm = permutacion(az, valores)
  const celda = (cx: number, cy: number) => en(valores, en(perm, en(perm, cx) + cy))
  return (x, y, mascara = 255) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi
    const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy)
    const x0 = xi & mascara, x1 = (xi + 1) & mascara, y0 = yi & mascara, y1 = (yi + 1) & mascara
    const aa = celda(x0, y0), bb = celda(x1, y0), cc = celda(x0, y1), dd = celda(x1, y1)
    return aa + (bb - aa) * ux + (cc - aa) * uy + (aa - bb - cc + dd) * ux * uy
  }
}

function permutacion(az: Azar, valores: Float32Array): Uint8Array {
  const perm = new Uint8Array(512)
  for (let i = 0; i < 256; i++) { valores[i] = az(); perm[i] = i }
  for (let i = 255; i > 0; i--) { const j = Math.floor(az() * (i + 1)), tmp = en(perm, i); perm[i] = en(perm, j); perm[j] = tmp }
  for (let i = 0; i < 256; i++) perm[i + 256] = en(perm, i)
  return perm
}

export function fbm2(rd: Ruido2, x: number, y: number, octavas: number): number {
  let suma = 0, amp = 0.5, frec = 1, total = 0
  for (let oc = 0; oc < octavas; oc++) { suma += amp * rd(x * frec, y * frec); total += amp; amp *= 0.5; frec *= 2.03 }
  return suma / total
}

/** Como fbm2, pero se repite cada `periodo` unidades en x: bandas de niebla sin costura. */
export function fbm2p(rd: Ruido2, x: number, y: number, octavas: number, periodo: number): number {
  let suma = 0, amp = 0.5, frec = 1, total = 0
  for (let oc = 0; oc < octavas; oc++) { suma += amp * rd(x * frec, y * frec, periodo * frec - 1); total += amp; amp *= 0.5; frec *= 2 }
  return suma / total
}

export function crestas2(rd: Ruido2, x: number, y: number, octavas: number): number {
  let suma = 0, amp = 0.5, frec = 1, total = 0
  for (let oc = 0; oc < octavas; oc++) {
    const cresta = 1 - Math.abs(2 * rd(x * frec, y * frec) - 1)
    suma += amp * cresta * cresta; total += amp; amp *= 0.5; frec *= 2.07
  }
  return suma / total
}

/**
 * Una imagen ya pintada, lista para `drawImage`: un lienzo si se pintó en la página, o un `ImageBitmap` si la pintó el
 * ayudante (Web Worker) y la entregó sin copiarla.
 */
export type Imagen = HTMLCanvasElement | ImageBitmap

/**
 * Lienzo nuevo para pintar. En el ayudante no hay `document`: se usa `OffscreenCanvas`, que tiene la misma API de
 * dibujo 2D; por eso se presenta con el mismo tipo y el resto del código pinta igual en los dos lugares.
 */
export function lienzoNuevo(ancho: number, alto: number): HTMLCanvasElement {
  const lienzo = typeof document === 'undefined'
    ? (new OffscreenCanvas(1, 1) as unknown as HTMLCanvasElement)
    : document.createElement('canvas')
  lienzo.width = Math.max(1, Math.ceil(ancho)); lienzo.height = Math.max(1, Math.ceil(alto))
  return lienzo
}

export function contexto(lienzo: HTMLCanvasElement): CanvasRenderingContext2D {
  const ctx = lienzo.getContext('2d')
  if (!ctx) throw new Error('El navegador no ofrece canvas 2D')
  return ctx
}

export interface Pixeles { lienzo: HTMLCanvasElement; ctx: CanvasRenderingContext2D; imagen: ImageData }

/** Un lienzo para pintar punto por punto (montañas, luna, nubes). */
export function pixeles(ancho: number, alto: number): Pixeles {
  const lienzo = lienzoNuevo(ancho, alto), ctx = contexto(lienzo)
  return { lienzo, ctx, imagen: ctx.createImageData(lienzo.width, lienzo.height) }
}
