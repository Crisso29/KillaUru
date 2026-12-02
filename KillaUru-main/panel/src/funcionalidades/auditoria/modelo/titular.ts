// Titular de Auditoría (diseño 2026-12): lo que conviene saber hoy, con la página de registros que ya llegó
import type { RegistroAuditoria } from '@/api/dtos/002-auditoria'

interface Datos {
  /** La página actual (los más recientes primero). */
  registros: readonly RegistroAuditoria[]
  /** `total` de GET /auditoria con los filtros actuales. */
  total: number
  filtrado: boolean
  ahora: Date
}

const plural = (cantidad: number, uno: string, varios: string) => `${cantidad} ${cantidad === 1 ? uno : varios}`
const diaUtc = (fecha: Date) => fecha.toISOString().slice(0, 10)

/**
 * Un bloqueo de cuenta de hoy es lo más urgente (puede ser un ataque o alguien que olvidó su contraseña).
 * Se cuentan solo los de la página cargada: con más de 50 registros en el día podría quedarse corto (vacío para la v2).
 */
export function titularAuditoria({ registros, total, filtrado, ahora }: Datos): string {
  if (filtrado) return `${plural(total, 'registro coincide', 'registros coinciden')} con los filtros.`
  const hoy = diaUtc(ahora)
  const bloqueos = registros.filter((registro) => registro.accion === 'CuentaBloqueada' && registro.ocurridoUtc.startsWith(hoy)).length
  if (bloqueos === 1) return 'Hoy se bloqueó 1 cuenta por intentos fallidos de inicio de sesión.'
  if (bloqueos > 1) return `Hoy se bloquearon ${bloqueos} cuentas por intentos fallidos de inicio de sesión.`
  return `${plural(total, 'registro guardado', 'registros guardados')}. Ninguna cuenta se bloqueó hoy.`
}
