import { brillo, brillosLuciernaga, crearBandas, crearEstrellas, crearLuciernagas, crearNubes } from './ambiente'
import type { BandaNiebla, Estrella, Luciernaga, Nube } from './ambiente'
import { crearArboles, type ArbolListo } from './arboles'
import { pintarCielo } from './cielo'
import { esDia, esc } from './estado'
import { pintarFrente } from './frente'
import { ampliar, definirMontes, pintarMontes } from './montes'
import type { Modo } from './paletas'
import { texturaGrano } from './suelo'
import { contexto, lienzoNuevo } from './utilidades'

/** Todo lo que se pinta una sola vez por tema y tamaño; cada cuadro solo dibuja estas capas y lo que se mueve. */
export interface Capas {
  modo: Modo; cielo: HTMLCanvasElement; lejanos: HTMLCanvasElement; medios: HTMLCanvasElement; altoMontes: number
  frente: HTMLCanvasElement; arboles: ArbolListo[]; estrellas: Estrella[]; nubes: Nube[]; bandas: BandaNiebla[]
  luciernagas: Luciernaga[]; brillos: HTMLCanvasElement[]; polen: HTMLCanvasElement; marca: HTMLCanvasElement
  vineta: HTMLCanvasElement; granos: CanvasPattern[]
}

/** Deja respirar al navegador entre pasos pesados: el formulario de acceso sigue respondiendo mientras se pinta. */
async function respirar(seguir: () => boolean): Promise<boolean> {
  await new Promise((listo) => setTimeout(listo, 0))
  return seguir()
}

/**
 * Pinta las capas del modo que tiene la escena (ver `ajustarEscena`), por partes. Devuelve null si mientras tanto
 * cambió el tema o el tamaño (`seguir` da false): ese trabajo ya no sirve.
 */
export async function construirCapas(ctx: CanvasRenderingContext2D, seguir: () => boolean): Promise<Capas | null> {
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
  return { ...fijas, ...animables(ctx) }
}

type Animables = Omit<Capas, 'cielo' | 'lejanos' | 'medios' | 'altoMontes' | 'frente' | 'arboles' | 'nubes' | 'bandas'>

function animables(ctx: CanvasRenderingContext2D): Animables {
  const dia = esDia()
  return {
    modo: esc.modo, estrellas: dia ? [] : crearEstrellas(),
    luciernagas: crearLuciernagas(dia ? 70 : 190, dia), brillos: brillosLuciernaga(), polen: brillo('#FFF6D8'), marca: brillo(esc.paleta.linea),
    vineta: vineta(), granos: [1, 2, 3].map((numero) => ctx.createPattern(texturaGrano(900 + numero), 'repeat')).filter((pa): pa is CanvasPattern => pa !== null),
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
