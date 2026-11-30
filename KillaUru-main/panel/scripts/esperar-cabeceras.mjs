// FR-011: cabeceras de seguridad que el panel publicado debe enviar.
// Tras subir, Cloudflare tarda unos segundos en servir la versión nueva: se reintenta antes de fallar.

export const CABECERAS_REQUERIDAS = [
  'strict-transport-security',
  'content-security-policy',
  'x-frame-options',
  'x-content-type-options',
  'referrer-policy',
]

/**
 * @param {{ consultar: () => Promise<Headers>, esperar: (ms: number) => Promise<void>,
 *           intentos?: number, pausaMs?: number }} opciones
 * @returns {Promise<string[]>} las que siguen faltando; vacío si están todas
 */
export async function cabecerasFaltantes({ consultar, esperar, intentos = 12, pausaMs = 5000 }) {
  let faltan = CABECERAS_REQUERIDAS
  for (let intento = 1; intento <= intentos; intento++) {
    const cabeceras = await consultar()
    faltan = CABECERAS_REQUERIDAS.filter((nombre) => !cabeceras.has(nombre))
    if (faltan.length === 0 || intento === intentos) return faltan
    await esperar(pausaMs)
  }
  return faltan
}
