// Línea corta bajo el tipo de cada caso en la cola de Moderación (diseño 2026-12, `.caso`)
import type { ElementoPendiente, ElementoPorRevisar } from '@/api/dtos/003-anomalias'
import { formatearRelativo } from '@/compartido/formato/relativo'
import { formatearUtcCorto } from '@/compartido/formato/fechas'

const plural = (cantidad: number, uno: string, varios: string) => `${cantidad} ${cantidad === 1 ? uno : varios}`

/** Por revisar: «4 vehículos · hace 3 h» (cuántos dudan del descarte y qué tan reciente es). */
export function lineaPorRevisar(caso: Pick<ElementoPorRevisar, 'vehiculos7d' | 'ultimaDeteccionUtc'>, ahora: Date): string {
  return `${plural(caso.vehiculos7d, 'vehículo', 'vehículos')} · ${formatearRelativo(caso.ultimaDeteccionUtc, ahora)}`
}

/** Esperan confirmación: «1 reporte · vence 4 dic 10:00 UTC» (si no llega un 2.º vehículo, expira, RN-08). */
export function lineaPendiente(caso: Pick<ElementoPendiente, 'reportes' | 'venceUtc'>): string {
  return `${plural(caso.reportes, 'reporte', 'reportes')} · vence ${formatearUtcCorto(caso.venceUtc)}`
}
