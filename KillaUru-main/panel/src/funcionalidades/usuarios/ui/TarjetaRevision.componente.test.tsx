// Tarjeta «Revisión de privilegios» a la derecha de la tabla (diseño 2026-12; FR-034, RNF-10). Patrón AAA.
import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { EstadoRevision } from '@/api/dtos/001-identidad'
import { TarjetaRevision } from './TarjetaRevision'

const REVISION: EstadoRevision = {
  ultimaRevisionUtc: '2026-10-01T00:00:00Z',
  venceUtc: '2026-12-04T05:00:00Z',
  administradores: [
    { id: 'a1', correo: 'admin@killauru.pe', rol: 'Administrador', estado: 'Activa', correoVerificado: true, fechaAltaUtc: '2026-01-15T00:00:00Z', ultimaSesionUtc: null },
  ],
}
const AHORA = new Date('2026-12-02T05:00:00Z')

describe('TarjetaRevision', () => {
  it('dice cuándo vence y lista a cada administrador', () => {
    // Arrange y Act
    render(<TarjetaRevision revision={REVISION} ahora={AHORA} onAbrir={() => {}} />)

    // Assert
    expect(screen.getByRole('heading', { name: 'Revisión de privilegios' })).toBeInTheDocument()
    expect(screen.getByText(/en 2 días/)).toBeInTheDocument()
    expect(screen.getByText('admin@killauru.pe')).toBeInTheDocument()
  })

  it('«Hacer revisión» abre el diálogo', async () => {
    // Arrange
    const onAbrir = vi.fn()
    render(<TarjetaRevision revision={REVISION} ahora={AHORA} onAbrir={onAbrir} />)

    // Act
    await userEvent.click(screen.getByRole('button', { name: 'Hacer revisión' }))

    // Assert
    expect(onAbrir).toHaveBeenCalledOnce()
  })

  it('vencida, lo avisa', () => {
    // Arrange y Act
    render(<TarjetaRevision revision={REVISION} ahora={new Date('2026-12-10T05:00:00Z')} onAbrir={() => {}} />)

    // Assert
    expect(screen.getByText(/ha vencido/)).toBeInTheDocument()
  })

  it('recuerda que ninguna cuenta está unida a los reportes (RNF-10)', () => {
    // Arrange y Act
    render(<TarjetaRevision revision={REVISION} ahora={AHORA} onAbrir={() => {}} />)

    // Assert
    expect(screen.getByText(/Ninguna cuenta está unida a viajes ni detecciones/)).toBeInTheDocument()
  })
})
