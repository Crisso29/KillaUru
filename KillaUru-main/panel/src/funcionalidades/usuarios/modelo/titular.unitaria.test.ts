// Titular de Usuarios (diseño 2026-12): cuántas cuentas hay y cuándo vence la revisión de privilegios. Patrón AAA.
import { describe, it, expect } from 'vitest'
import { titularUsuarios } from './titular'

describe('titularUsuarios', () => {
  it('sin filtros cuenta las cuentas y los administradores, y dice cuándo vence la revisión', () => {
    // Arrange y Act
    const titular = titularUsuarios({ total: 214, administradores: 2, filtrado: false, diasRevision: 2 })

    // Assert
    expect(titular).toBe('214 cuentas registradas y 2 administradores con acceso al panel. La revisión de privilegios vence en 2 días.')
  })

  it('en singular cuando hay uno', () => {
    // Arrange y Act
    const titular = titularUsuarios({ total: 1, administradores: 1, filtrado: false, diasRevision: 1 })

    // Assert
    expect(titular).toBe('1 cuenta registrada y 1 administrador con acceso al panel. La revisión de privilegios vence en 1 día.')
  })

  it('con filtros dice cuántas coinciden', () => {
    // Arrange y Act
    const titular = titularUsuarios({ total: 3, administradores: 2, filtrado: true, diasRevision: 10 })

    // Assert
    expect(titular).toBe('3 cuentas coinciden con los filtros. La revisión de privilegios vence en 10 días.')
  })

  it('la revisión vence hoy o ya venció', () => {
    // Arrange y Act
    const hoy = titularUsuarios({ total: 4, administradores: 1, filtrado: false, diasRevision: 0 })
    const vencida = titularUsuarios({ total: 4, administradores: 1, filtrado: false, diasRevision: -3 })

    // Assert
    expect(hoy).toMatch(/La revisión de privilegios vence hoy\.$/)
    expect(vencida).toMatch(/La revisión de privilegios ya venció\.$/)
  })

  it('sin datos de la revisión, solo las cuentas', () => {
    // Arrange y Act
    const titular = titularUsuarios({ total: 4, administradores: null, filtrado: false, diasRevision: null })

    // Assert
    expect(titular).toBe('4 cuentas registradas.')
  })
})
