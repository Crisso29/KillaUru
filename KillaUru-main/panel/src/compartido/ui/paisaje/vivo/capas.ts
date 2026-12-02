import { brillo, brillosLuciernaga, crearBandas, crearEstrellas, crearLuciernagas, crearNubes } from './ambiente'
import type { BandaNiebla, Estrella, Luciernaga, Nube } from './ambiente'
import { crearArboles, type ArbolListo } from './arboles'
import { pintarCielo } from './cielo'
import { esDia, esc } from './estado'
import { pintarFrente } from './frente'
import { ampliar, definirMontes, pintarMontes } from './montes'
import type { Modo } from './paletas'
import { texturaGrano } from './suelo'
import { contexto, lienzoNuevo, type Imagen } from './utilidades'

/**
 * Todo lo que se pinta una sola vez por tema y tamaño, tal como sale del pintor (el ayudante o la página). Es pesado:
 * por eso se pinta aparte y cada cuadro solo dibuja estas imágenes y lo que se mueve.
 */
export interface CapasPintadas {
  modo: Modo; cielo: Imagen; lejanos: Imagen; medios: Imagen; altoMontes: number
  frente: Imagen; arboles: ArbolListo[]; estrellas: Estrella[]; nubes: Nube[]; bandas: BandaNiebla[]
  luciernagas: Luciernaga[]; brillos: Imagen[]; polen: Imagen; marca: Imagen; vineta: Imagen; texturasGrano: Imagen[]
}

/** Las capas listas para animar: el grano ya es un patrón del lienzo de la página (un patrón no viaja entre hilos). */
export interface Capas extends Omit<CapasPintadas, 'texturasGrano'> { granos: CanvasPattern[] }

/** Deja respirar entre pasos pesados: en la página, el formulario sigue respondiendo; en el ayudante, llega un aviso. */
async function respirar(seguir: () => boolean): Promise<boolean> {
  await new Promise((listo) => setTimeout(listo, 0))
  return seguir()
}

/**
 * Pinta las capas del modo que tiene la escena (ver `ajustarEscena`), por partes. Devuelve null si mientras tanto
 * cambió el tema o el tamaño (`seguir` da false): ese trabajo ya no sirve. No usa la página: corre igual en el ayudante.
 */
export async function pintarCapas(seguir: () => boolean): Promise<CapasPintadas | null> {
  const defs = definirMontes(), cielo = pintarCielo()
  if (!(await respirar(seguir))) return null
  const lejanos = pintarMontes([defs.lejana])
  if (!(await respirar(seguir))) return null
  const medios = pintarMontes([defs.media])
  if (!(await respirar(seguir))) return null
  const frente = pintarFrente(defs.frente)
  if (!(await respirar(seguir))) return null
  const arboles = crearArboles()
  if (!(await respirar(seguir))) return null
  const nubes = crearNubes(), bandas = crearBandas()
  if (!(await respirar(seguir))) return null
  const fijas = { cielo, lejanos: ampliar(lejanos), medios: ampliar(medios), altoMontes: lejanos.alto, frente, arboles, nubes, bandas }
  return { ...fijas, ...animables() }
}

/** Convierte las texturas de grano en patrones del lienzo donde se va a animar. */
export function armarCapas({ texturasGrano, ...resto }: CapasPintadas, ctx: CanvasRenderingContext2D): Capas {
  const granos = texturasGrano.map((textura) => ctx.createPattern(textura, 'repeat')).filter((patron): patron is CanvasPattern => patron !== null)
  return { ...resto, granos }
}

type Animables = Pick<CapasPintadas, 'modo' | 'estrellas' | 'luciernagas' | 'brillos' | 'polen' | 'marca' | 'vineta' | 'texturasGrano'>

function animables(): Animables {
  const dia = esDia()
  return {
    modo: esc.modo, estrellas: dia ? [] : crearEstrellas(),
    luciernagas: crearLuciernagas(dia ? 70 : 190, dia), brillos: brillosLuciernaga(), polen: brillo('#FFF6D8'), marca: brillo(esc.paleta.linea),
    vineta: vineta(), texturasGrano: [1, 2, 3].map((numero) => texturaGrano(900 + numero)),
  }
}

/** Oscurece los bordes para que la mirada vaya al centro (más de noche). */
function vineta(): HTMLCanvasElement {
  const { ancho, alto, dpr, paleta } = esc, lienzo = lienzoNuevo(ancho * dpr, alto * dpr), ctx = contexto(lienzo)
  ctx.scale(dpr, dpr)
  const grad = ctx.createRadialGradient(ancho / 2, alto * 0.45, Math.min(ancho, alto) * 0.35, ancho / 2, alto * 0.5, Math.max(ancho, alto) * 0.78)
  grad.addColorStop(0, 'rgba(2,8,11,0)'); grad.addColorStop(1, `rgba(2,8,11,${paleta.vineta})`)
  ctx.fillStyle = grad; ctx.fillRect(0, 0, ancho, alto)
  return lienzo
}
