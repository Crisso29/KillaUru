// Titular de Usuarios (diseño 2026-12): cuántas cuentas hay y cuándo vence la revisión de privilegios (FR-031, FR-034)

interface Datos {
  /** `total` de GET /usuarios con los filtros actuales. */
  total: number
  /** Administradores con acceso, según GET /usuarios/revision (`null` mientras no llega). */
  administradores: number | null
  /** Si hay búsqueda, rol o estado elegidos: entonces `total` no son todas las cuentas. */
  filtrado: boolean
  /** Días que faltan para que venza la revisión (ver [diasRestantes]); `null` si no se conoce. */
  diasRevision: number | null
}

const plural = (cantidad: number, uno: string, varios: string) => `${cantidad} ${cantidad === 1 ? uno : varios}`

function fraseRevision(dias: number): string {
  if (dias < 0) return 'La revisión de privilegios ya venció.'
  if (dias === 0) return 'La revisión de privilegios vence hoy.'
  return `La revisión de privilegios vence en ${plural(dias, 'día', 'días')}.`
}

function fraseCuentas({ total, administradores, filtrado }: Datos): string {
  if (filtrado) return `${plural(total, 'cuenta coincide', 'cuentas coinciden')} con los filtros.`
  const cuentas = plural(total, 'cuenta registrada', 'cuentas registradas')
  if (administradores === null) return `${cuentas}.`
  return `${cuentas} y ${plural(administradores, 'administrador', 'administradores')} con acceso al panel.`
}

/** Una frase para la cabecera, solo con lo que traen los dos contratos (sin contar aparte por rol). */
export function titularUsuarios(datos: Datos): string {
  const cuentas = fraseCuentas(datos)
  return datos.diasRevision === null ? cuentas : `${cuentas} ${fraseRevision(datos.diasRevision)}`
}
