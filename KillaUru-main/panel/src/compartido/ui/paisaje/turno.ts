/**
 * Turno del paisaje (pedido del autor 2026-12-02: «si pasa algo urgente, alguien debe ingresar rápido, no esperar sus
 * adornitos»). Pintar el paisaje animado ocupa la página varios cientos de milisegundos de golpe; si coincide con el
 * desafío anti-bot de Cloudflare, el desafío tarda segundos más. Por eso lo urgente pide prioridad y el paisaje espera
 * a que termine (mientras tanto se ve la foto quieta, que es el mismo paisaje). Hay una sola página a la vez: el
 * estado es del módulo.
 */

/** Si lo urgente nunca termina (sin internet, Cloudflare caído), el paisaje arranca igual. */
const ESPERA_MAXIMA_MS = 5000

let urgentes = 0
const esperando = new Set<() => void>()

/** Lo urgente avisa que empieza; la función devuelta avisa que terminó (llamarla de nuevo no hace nada). */
export function pedirPrioridad(): () => void {
  urgentes++
  let soltado = false
  return () => {
    if (soltado) return
    soltado = true; urgentes--
    if (urgentes === 0) esperando.forEach((avisar) => avisar())
  }
}

/**
 * Se cumple cuando no queda nada urgente en marcha, o a los 5 s. Mira después de que la página terminó de montarse,
 * porque el desafío pide prioridad al montarse, quizá después que el paisaje.
 */
export function esperarTurno(): Promise<void> {
  return new Promise((listo) => {
    setTimeout(() => {
      if (urgentes === 0) { listo(); return }
      const terminar = (): void => { clearTimeout(tope); esperando.delete(terminar); listo() }
      const tope = setTimeout(terminar, ESPERA_MAXIMA_MS)
      esperando.add(terminar)
    }, 0)
  })
}
