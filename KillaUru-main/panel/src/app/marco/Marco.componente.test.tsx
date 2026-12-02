import { describe, it, expect, vi } from 'vitest'
import { renderizar, screen, within } from '@/../pruebas/renderizar'
import { Marco } from './Marco'

// T019 — menú Operación/Administración, contador, «DEMO», sesión, «Salir»

const SESION_ACTIVA = {
  tipo: 'activa' as const,
  expiraAccesoUtc: new Date(Date.now() + 5 * 60_000),
  sesionVenceUtc: new Date(Date.now() + 4 * 3600_000),
  desfaseMs: 0,
  correo: 'ops@killauru.pe',
}

function renderMarco(props?: Partial<Parameters<typeof Marco>[0]>) {
  return renderizar(
    <Marco
      sesion={SESION_ACTIVA}
      porRevisar={0}
      onSalir={() => {}}
      entorno="pruebas"
      {...props}
    >
      <main>Contenido</main>
    </Marco>,
  )
}

describe('Marco', () => {
  it('muestra «Operación» y «Administración» en el menú', () => {
    // Arrange y Act
    renderMarco()

    // Assert
    expect(screen.getByText('Operación')).toBeTruthy()
    expect(screen.getByText('Administración')).toBeTruthy()
  })

  it('muestra contador de «Por revisar» cuando > 0', () => {
    // Arrange y Act
    renderMarco({ porRevisar: 5 })

    // Assert
    expect(screen.getByText('5')).toBeTruthy()
  })

  it('muestra «DEMO» cuando entorno ≠ produccion', () => {
    // Arrange y Act
    renderMarco({ entorno: 'pruebas' })

    // Assert
    expect(screen.getByText('DEMO')).toBeTruthy()
  })

  it('NO muestra «DEMO» en produccion', () => {
    // Arrange y Act
    renderMarco({ entorno: 'produccion' })

    // Assert
    expect(screen.queryByText('DEMO')).toBeNull()
  })

  it('muestra «Sesión hasta» con hora de vencimiento', () => {
    // Arrange y Act
    renderMarco()

    // Assert
    expect(screen.getByText(/Sesión hasta/)).toBeTruthy()
  })

  it('«Salir» llama a onSalir', async () => {
    // Arrange
    const onSalir = vi.fn()
    renderMarco({ onSalir })
    const user = (await import('@testing-library/user-event')).default.setup()

    // Act
    await user.click(screen.getByRole('button', { name: /Salir/i }))

    // Assert
    expect(onSalir).toHaveBeenCalledOnce()
  })

  // Diseño 2026-12: no hay barra superior; búsqueda, tema y estado del servicio viven en el menú lateral oscuro.
  it('el menú lateral tiene la búsqueda rápida, el selector de tema y el estado del servicio', () => {
    // Arrange y Act
    renderMarco({ urlEstado: 'https://estado.killauru.test' })

    // Assert
    const lateral = within(screen.getByRole('complementary'))
    expect(lateral.getByRole('searchbox', { name: 'Búsqueda rápida' })).toBeTruthy()
    expect(lateral.getByRole('button', { name: 'Modo claro' })).toBeTruthy()
    expect(lateral.getByRole('link', { name: /Estado del servicio/ }).getAttribute('href')).toBe('https://estado.killauru.test')
    expect(screen.queryByLabelText('Estás en')).toBeNull()
  })

  it('enlace «Saltar al contenido» apunta a #contenido', () => {
    // Arrange y Act
    renderMarco()

    // Assert
    const enlace = screen.getByRole('link', { name: /Saltar/i })
    expect(enlace.getAttribute('href')).toBe('#contenido')
  })
})
