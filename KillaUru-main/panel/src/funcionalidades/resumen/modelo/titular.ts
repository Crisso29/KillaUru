// Titular del Resumen (diseño 2026-12): cuántas anomalías activas hay y dónde está la más grave
import type { AnomaliaFeature } from '@/api/dtos/002-mapa'
import { formatearKm } from '@/compartido/formato/km'

/**
 * Solo usa lo que da el contrato del mapa (estado, severidad, km y última detección): el número de reportes no viaja
 * en la colección, así que no se menciona. Ante empate de severidad, gana la que se detectó más recientemente.
 */
export function titularResumen(anomalias: AnomaliaFeature[]): string {
  const activas = anomalias.filter((anomalia) => anomalia.properties.estado === 'Activa')
  if (activas.length === 0) return 'No hay anomalías activas en el corredor.'
  const km = formatearKm(masGrave(activas).properties.kmVia)
  if (activas.length === 1) return `Hay 1 anomalía activa. Está en el km ${km}.`
  return `Hay ${activas.length} anomalías activas. La más grave está en el km ${km}.`
}

function masGrave(activas: AnomaliaFeature[]): AnomaliaFeature {
  return activas.reduce((elegida, otra) => {
    const actual = elegida.properties, candidata = otra.properties
    if (candidata.severidad !== actual.severidad) return candidata.severidad > actual.severidad ? otra : elegida
    return candidata.ultimaDeteccionUtc > actual.ultimaDeteccionUtc ? otra : elegida
  })
}
