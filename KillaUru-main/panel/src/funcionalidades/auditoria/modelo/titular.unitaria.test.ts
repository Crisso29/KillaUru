// Titular de Auditoría (diseño 2026-12): lo que conviene saber hoy, con la página que ya llegó. Patrón AAA.
import { describe, it, expect } from 'vitest'
import type { RegistroAuditoria } from '@/api/dtos/002-auditoria'
import { titularAuditoria } from './titular'

const HOY = new Date('2026-12-02T15:00:00Z')

function registro(accion: RegistroAuditoria['accion'], ocurridoUtc = '2026-12-02T13:28:00Z'): RegistroAuditoria {
  return { id: 1, ocurridoUtc, actorId: null, actorRol: 'Sistema', categoria: 'Sesion', accion, objetivo: null, contexto: {} }
}

describe('titularAuditoria', () => {
  it('si hoy se bloqueó una cuenta, lo dice primero', () => {
    // Arrange
    const registros = [registro('CuentaBloqueada'), registro('InicioSesionFallido')]

    // Act
    const titular = titularAuditoria({ registros, total: 1284, filtrado: false, ahora: HOY })

    // Assert
    expect(titular).toBe('Hoy se bloqueó 1 cuenta por intentos fallidos de inicio de sesión.')
  })

  it('varios bloqueos hoy van en plural; los de otro día no cuentan', () => {
    // Arrange
    const registros = [registro('CuentaBloqueada'), registro('CuentaBloqueada'), registro('CuentaBloqueada', '2026-12-01T10:00:00Z')]

    // Act
    const titular = titularAuditoria({ registros, total: 3, filtrado: false, ahora: HOY })

    // Assert
    expect(titular).toBe('Hoy se bloquearon 2 cuentas por intentos fallidos de inicio de sesión.')
  })

  it('sin bloqueos hoy, cuenta los registros guardados', () => {
    // Arrange y Act
    const titular = titularAuditoria({ registros: [registro('DatasetExportado')], total: 1284, filtrado: false, ahora: HOY })

    // Assert
    expect(titular).toBe('1284 registros guardados. Ninguna cuenta se bloqueó hoy.')
  })

  it('con filtros dice cuántos coinciden', () => {
    // Arrange y Act
    const titular = titularAuditoria({ registros: [registro('CuentaBloqueada')], total: 1, filtrado: true, ahora: HOY })

    // Assert
    expect(titular).toBe('1 registro coincide con los filtros.')
  })
})
