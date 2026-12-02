// Perfil del corredor (diseño 2026-12): la altitud de la vía por km y la geometría del gráfico del Resumen.
// Los datos salen de `config/perfilCorredor.ts` (SRTM 90 m cada 2 km); aquí solo hay reglas puras.

/** [km de la vía, metros sobre el mar], ordenado por km. */
export type Perfil = ReadonlyArray<readonly [number, number]>

const MIL = 1000

/** Altitud en un km cualquiera: se interpola entre las dos muestras vecinas; fuera del perfil, el extremo. */
export function altitudEnKm(km: number, perfil: Perfil): number {
  const despues = perfil.findIndex(([kmMuestra]) => kmMuestra >= km)
  if (despues <= 0) return despues === 0 ? perfil[0]![1] : perfil.at(-1)![1]
  const [km0, m0] = perfil[despues - 1]!, [km1, m1] = perfil[despues]!
  return m0 + ((km - km0) / (km1 - km0)) * (m1 - m0)
}

export function puntoMasAlto(perfil: Perfil): { km: number; metros: number } {
  const [km, metros] = perfil.reduce((cima, muestra) => (muestra[1] > cima[1] ? muestra : cima))
  return { km, metros }
}

/** Escala del lienzo: km → x, metros → y (0 m abajo), con el eje hasta el próximo millar sobre la cima. */
export function escalaPerfil(perfil: Perfil, { ancho, alto }: { ancho: number; alto: number }) {
  const kmFinal = perfil.at(-1)![0]
  const techo = Math.ceil(puntoMasAlto(perfil).metros / MIL) * MIL
  const x = (km: number) => (km / kmFinal) * ancho
  const y = (metros: number) => alto - (metros / techo) * alto
  const linea = perfil.map(([km, metros], i) => `${i ? 'L' : 'M'}${x(km).toFixed(1)} ${y(metros).toFixed(1)}`).join(' ')
  return {
    x, y, techo, linea,
    area: `${linea} L${ancho.toFixed(1)} ${alto.toFixed(1)} L0.0 ${alto.toFixed(1)} Z`,
    guias: Array.from({ length: techo / MIL - 1 }, (_, i) => (i + 1) * MIL), // el techo queda libre para la cima
  }
}
