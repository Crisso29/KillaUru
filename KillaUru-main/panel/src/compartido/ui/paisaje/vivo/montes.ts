import { astro, esDia, esc } from './estado'
import {
  azar, contexto, crestas, crestas2, en, fbm, lienzoNuevo, mezcla, pixeles, rgb, ruido, ruido2, sat, suave, type Rgb, type Ruido2,
} from './utilidades'

/**
 * Cordilleras pintadas punto por punto: cada ladera recibe luz según hacia dónde mira (el astro está a la izquierda),
 * tiene quebradas, nieve que se acumula donde la pendiente es suave, filo de luz en la cresta y bruma al pie.
 */
export interface DefMonte {
  semilla: number; base: number; amplitud: number; escala: number; color: string; bruma: number; rugosidad: number
  crestas?: boolean; nieve?: number; bosque?: boolean; valle?: boolean
}

export interface Capa extends DefMonte {
  rd2: Ruido2; rdw: Ruido2; cima: Float32Array; nivelNieve: Float32Array; pendCorta: Float32Array; pendLarga: Float32Array
  luz: Rgb; sombra: Rgb; oscuro: Rgb; memo: { i: number; j: number; valor: number }
}

interface Config { escala: number; astroX: number; luzCresta: Rgb; bruma: Rgb; nieveLuz: Rgb; nieveSombra: Rgb }

export interface Montes { img: HTMLCanvasElement; alto: number; capas: Capa[]; escala: number }

export function definirMontes(): { lejana: DefMonte; media: DefMonte; frente: DefMonte[] } {
  const { alto, ancho, cam, paleta } = esc, hy = cam.horizonte, dia = esDia()
  return {
    lejana: { semilla: 11, base: hy - alto * 0.07, amplitud: alto * 0.4, escala: ancho * 0.15, crestas: true, color: paleta.lejana,
      nieve: dia ? 0.9 : 0.85, bruma: dia ? 0.17 : 0.26, rugosidad: Math.max(14, ancho * 0.016) },
    media: { semilla: 23, base: hy - alto * 0.02, amplitud: alto * 0.26, escala: ancho * 0.11, crestas: true, color: paleta.media,
      nieve: dia ? 0.45 : 0.5, bruma: dia ? 0.12 : 0.14, rugosidad: Math.max(11, ancho * 0.012) },
    frente: [
      { semilla: 37, base: hy + 2, amplitud: alto * 0.12, escala: ancho * 0.09, color: paleta.cercana, bosque: true, bruma: dia ? 0.5 : 0.42, rugosidad: 9 },
      { semilla: 53, base: hy + 2, amplitud: alto * 0.06, escala: ancho * 0.06, color: paleta.colina, bosque: true, valle: true, bruma: dia ? 0.38 : 0.3, rugosidad: 7 },
    ],
  }
}

export function pintarMontes(lista: DefMonte[]): Montes {
  const alto = esc.cam.horizonte + 8, escala = Math.min(1, Math.sqrt(1.1e6 / (esc.ancho * alto)))
  const an = Math.ceil(esc.ancho * escala), al = Math.ceil(alto * escala), px = pixeles(an, al)
  const capas = lista.map((def) => prepararCapa(def, an, escala)), cfg = configuracion(escala)
  for (let j = 0; j < al; j++) for (let i = 0; i < an; i++) componerPixel(capas, cfg, px.imagen.data, i, j, an)
  px.ctx.putImageData(px.imagen, 0, 0)
  return { img: px.lienzo, alto, capas, escala }
}

/** Pasa la imagen calculada (a menor resolución) al tamaño de la pantalla. */
export function ampliar(montes: Montes): HTMLCanvasElement {
  const lienzo = lienzoNuevo(esc.ancho * esc.dpr, montes.alto * esc.dpr), ctx = contexto(lienzo)
  ctx.imageSmoothingQuality = 'high'; ctx.drawImage(montes.img, 0, 0, lienzo.width, lienzo.height)
  return lienzo
}

function prepararCapa(def: DefMonte, an: number, escala: number): Capa {
  const rd = ruido(azar(def.semilla)), alturas = new Float32Array(an), cima = new Float32Array(an), nivelNieve = new Float32Array(an)
  for (let i = 0; i < an; i++) {
    const x = (i + 0.5) / escala
    let altura = def.amplitud * (def.crestas ? crestas(rd, x / def.escala, 5) : fbm(rd, x / def.escala, 4))
    if (def.valle) altura *= 1 - 0.8 * Math.exp(-(((x - esc.cam.fuga) / (esc.ancho * 0.075)) ** 2))
    alturas[i] = altura; cima[i] = def.base - altura; nivelNieve[i] = 0.58 + 0.2 * rd(x / 37 + 50)
  }
  return { ...def, ...colores(def), rd2: ruido2(def.semilla * 7 + 1), rdw: ruido2(def.semilla * 13 + 5), cima, nivelNieve,
    pendCorta: pendiente(alturas, 5, escala), pendLarga: pendiente(alturas, 30, escala), memo: { i: -9, j: -9, valor: 0 } }
}

function pendiente(alturas: Float32Array, paso: number, escala: number): Float32Array {
  const salto = Math.max(1, Math.round(paso * escala)), an = alturas.length, salida = new Float32Array(an)
  for (let i = 0; i < an; i++) salida[i] = (en(alturas, Math.min(an - 1, i + salto)) - en(alturas, Math.max(0, i - salto))) / ((2 * salto) / escala)
  return salida
}

function colores(def: DefMonte): { luz: Rgb; sombra: Rgb; oscuro: Rgb } {
  const dia = esDia(), pal = esc.paleta
  return { luz: rgb(mezcla(def.color, dia ? '#FFFFFF' : pal.astro, dia ? 0.3 : 0.22)),
    sombra: rgb(mezcla(def.color, dia ? '#2C4756' : pal.cieloAlto, dia ? 0.46 : 0.5)), oscuro: rgb(mezcla(def.color, pal.sombraArbol, 0.7)) }
}

function configuracion(escala: number): Config {
  const dia = esDia(), pal = esc.paleta
  return { escala, astroX: astro().x, luzCresta: rgb(dia ? '#FFFFFF' : pal.astro), bruma: rgb(mezcla(pal.niebla, pal.cieloBajo, 0.45)),
    nieveLuz: rgb(pal.nieve), nieveSombra: rgb(pal.nieveSombra) }
}

const color = [0, 0, 0]

/** Suma las capas de adelante hacia atrás hasta que el punto queda cubierto. */
function componerPixel(capas: Capa[], cfg: Config, datos: Uint8ClampedArray, i: number, j: number, an: number): void {
  const x = (i + 0.5) / cfg.escala, y = (j + 0.5) / cfg.escala, dir = Math.max(-1, Math.min(1, (x - cfg.astroX) / (esc.ancho * 0.12)))
  let cubierto = 0, rojo = 0, verde = 0, azul = 0
  for (let ca = capas.length - 1; ca >= 0 && cubierto < 0.996; ca--) {
    const capa = capas[ca], dy = capa ? y - en(capa.cima, i) : -1
    if (!capa || dy < -0.5 / cfg.escala) continue
    tono(capa, x, y, i, j, dy, dir, cfg)
    const peso = (1 - cubierto) * sat(dy * cfg.escala + 0.5)
    rojo += peso * en(color, 0); verde += peso * en(color, 1); azul += peso * en(color, 2); cubierto += peso
  }
  if (cubierto <= 0) return
  const of = (j * an + i) * 4, grano = Math.random() - 0.5
  datos[of] = rojo / cubierto + grano; datos[of + 1] = verde / cubierto + grano; datos[of + 2] = azul / cubierto + grano; datos[of + 3] = cubierto * 255
}

/** Color de un punto de ladera: luz por orientación, quebradas, bosque o nieve, filo de luz y bruma. */
function tono(capa: Capa, x: number, y: number, i: number, j: number, dy: number, dir: number, cfg: Config): void {
  const prof = dy / capa.amplitud, altura = (capa.base - y) / capa.amplitud, { valor, delta } = relieve(capa, x, y, i, j, cfg.escala)
  const mm = sat(prof * 2.5), macro = limitar((en(capa.pendCorta, i) * (1 - mm) + en(capa.pendLarga, i) * mm) * dir * 0.4, 0.42)
  const micro = limitar(delta * cfg.escala * capa.rugosidad * 0.6 * dir, 0.2)
  const lum = sat(0.44 + macro * 1.15 + micro * 0.7 + (valor - 0.35) * 0.22)
  for (let ca = 0; ca < 3; ca++) color[ca] = en(capa.sombra, ca) + (en(capa.luz, ca) - en(capa.sombra, ca)) * lum
  if (capa.bosque) bosque(capa, x, y)
  if (capa.nieve) nieve(capa, i, { altura, valor, prof, macro, micro }, cfg)
  acercar(cfg.luzCresta, Math.max(0, 1 - dy / 1.5) * sat(0.5 + macro * 2.5) * (esDia() ? 0.35 : 0.45))
  acercar(cfg.bruma, brumaDe(capa, altura))
}

const limitar = (valor: number, tope: number): number => Math.max(-tope, Math.min(tope, valor))

function acercar(hacia: Rgb, peso: number): void {
  for (let ca = 0; ca < 3; ca++) color[ca] = en(color, ca) + (en(hacia, ca) - en(color, ca)) * peso
}

/** Valor de las quebradas y su cambio respecto del punto anterior (se recuerda para no calcularlo dos veces). */
function relieve(capa: Capa, x: number, y: number, i: number, j: number, escala: number): { valor: number; delta: number } {
  const gy = (y / capa.rugosidad) * 0.5, quebrada = (gx: number) => crestas2(capa.rd2, gx + capa.rdw(gx * 0.3, gy * 0.7) * 1.3, gy, 4)
  const valor = quebrada(x / capa.rugosidad)
  const previo = capa.memo.i === i - 1 && capa.memo.j === j ? capa.memo.valor : quebrada((x - 1 / escala) / capa.rugosidad)
  capa.memo.i = i; capa.memo.j = j; capa.memo.valor = valor
  return { valor, delta: valor - previo }
}

/** Copas de árboles en grumos sobre las colinas cercanas. */
function bosque(capa: Capa, x: number, y: number): void {
  const textura = capa.rd2(x / 2.1 + 40, y / 1.6), grupo = suave(0.38, 0.62, capa.rdw(x / 26, y / 14))
  acercar(capa.oscuro, 0.5 * grupo + 0.25)
  for (let ca = 0; ca < 3; ca++) color[ca] = en(color, ca) * (0.74 + 0.38 * textura)
}

interface Relieve { altura: number; valor: number; prof: number; macro: number; micro: number }

function nieve(capa: Capa, i: number, rel: Relieve, cfg: Config): void {
  let cantidad = suave(-0.03, 0.06, rel.altura - en(capa.nivelNieve, i) + (rel.valor - 0.35) * 0.5 - rel.prof * 0.06) * (capa.nieve ?? 0)
  cantidad *= 1 - 0.45 * suave(1, 2.2, Math.abs(en(capa.pendCorta, i)))
  if (cantidad <= 0.003) return
  const luz = sat(0.4 + rel.macro * 1.4 + rel.micro * 1.1)
  const tonoNieve: Rgb = [0, 1, 2].map((ca) => en(cfg.nieveSombra, ca) + (en(cfg.nieveLuz, ca) - en(cfg.nieveSombra, ca)) * luz) as Rgb
  acercar(tonoNieve, cantidad)
}

/** Perspectiva aérea: al pie, el valle se pierde en la niebla. */
function brumaDe(capa: Capa, altura: number): number {
  if (capa.bosque) return capa.bruma + (1 - capa.bruma) * 0.2 * suave(0.35, 1, 1 - altura)
  return Math.min(0.97, capa.bruma + (1 - capa.bruma) * (0.4 * suave(0.3, 0.85, 1 - altura) + 0.6 * suave(0.78, 1.04, 1 - altura)))
}
