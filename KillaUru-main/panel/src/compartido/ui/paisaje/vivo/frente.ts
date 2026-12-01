import { arbolesLejanos } from './arboles'
import { esDia, esc } from './estado'
import { pintarMontes, type DefMonte, type Montes } from './montes'
import { lucesPueblo, neblina, pintarBaches, pintarCarretera, pintarSuelo, texturaGrano } from './suelo'
import { azar, contexto, en, lienzoNuevo, mezcla } from './utilidades'

/** Capa fija de adelante: colinas con bosque, suelo, carretera con baches, caseríos de noche y el bosque lejano. */
export function pintarFrente(colinas: DefMonte[]): HTMLCanvasElement {
  const { ancho, alto, dpr, cam } = esc, lienzo = lienzoNuevo(ancho * dpr, alto * dpr), ctx = contexto(lienzo)
  ctx.scale(dpr, dpr); ctx.imageSmoothingQuality = 'high'
  const montes = pintarMontes(colinas)
  ctx.drawImage(montes.img, 0, 0, ancho, montes.alto)
  pinitosSobreColinas(ctx, montes)
  pintarSuelo(ctx); pintarCarretera(ctx); pintarBaches(ctx)
  texturaSuelo(ctx)
  if (!esDia()) lucesPueblo(ctx)
  arbolesLejanos(ctx)
  neblina(ctx, cam.horizonte + 2, alto * 0.025, esDia() ? 0.5 : 0.4)
  return lienzo
}

/** Pinos diminutos sobre el lomo de cada colina, solo donde la colina de adelante no los tapa. */
function pinitosSobreColinas(ctx: CanvasRenderingContext2D, montes: Montes): void {
  montes.capas.forEach((capa, numero) => {
    const az = azar(capa.semilla + 9), delante = montes.capas.slice(numero + 1)
    ctx.fillStyle = mezcla(capa.color, esc.paleta.sombraArbol, 0.55)
    for (let x = -4; x <= esc.ancho + 4; x += 3) {
      const i = Math.max(0, Math.min(montes.img.width - 1, Math.floor(x * montes.escala))), y = en(capa.cima, i)
      if (az() > 0.55) continue
      const alto = 3 + az() * 6
      if (!delante.every((otra) => en(otra.cima, i) > y + 6)) continue
      ctx.beginPath(); ctx.moveTo(x - alto * 0.32, y + 2); ctx.lineTo(x, y - alto); ctx.lineTo(x + alto * 0.32, y + 2); ctx.fill()
    }
  })
}

/** Textura fina sobre suelo y asfalto, para que no se vean lisos como plástico. */
function texturaSuelo(ctx: CanvasRenderingContext2D): void {
  const patron = ctx.createPattern(texturaGrano(5, 256), 'repeat')
  if (!patron) return
  ctx.save(); ctx.globalCompositeOperation = 'soft-light'; ctx.globalAlpha = esDia() ? 0.14 : 0.22
  ctx.fillStyle = patron; ctx.fillRect(0, esc.cam.horizonte, esc.ancho, esc.alto - esc.cam.horizonte); ctx.restore()
}
