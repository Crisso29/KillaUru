// Interruptores de estado de la tarjeta de filtros del mapa (diseño 2026-12, `.capas`)
import type { AnomaliaFeature, EstadoAnomalia } from '@/api/dtos/002-mapa'
import type { FiltrosMapa } from './filtros'

/** Orden fijo de los estados: el de la leyenda y el de la URL (`?estado=`). */
export const ESTADOS_EN_ORDEN: readonly EstadoAnomalia[] = ['Activa', 'PendienteConfirmacion', 'Expirada', 'Reparada', 'Descartada']

/**
 * Enciende el estado si está apagado y lo apaga si está encendido.
 * Devuelve filtros nuevos (no cambia los recibidos) y deja los estados en [ESTADOS_EN_ORDEN].
 */
export function alternarEstado(filtros: FiltrosMapa, estado: EstadoAnomalia): FiltrosMapa {
  const encendido = filtros.estados.includes(estado)
  const estados = ESTADOS_EN_ORDEN.filter((cada) => (cada === estado ? !encendido : filtros.estados.includes(cada)))
  return { ...filtros, estados }
}

/** Cuántas anomalías de cada estado hay entre las que muestra el mapa (los apagados cuentan 0). */
export function contarPorEstado(visibles: readonly AnomaliaFeature[]): Record<EstadoAnomalia, number> {
  const cuenta = Object.fromEntries(ESTADOS_EN_ORDEN.map((estado) => [estado, 0])) as Record<EstadoAnomalia, number>
  for (const anomalia of visibles) cuenta[anomalia.properties.estado] += 1
  return cuenta
}
