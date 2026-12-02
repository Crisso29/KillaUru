// Cabecera de página del diseño 2026-12: ceja con el nombre (h1), titular con el hallazgo y acciones. Patrón AAA.
import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { CabeceraPagina } from './CabeceraPagina'

describe('CabeceraPagina', () => {
  it('el nombre de la página es el único h1 y la descripción lo acompaña en la ceja', () => {
    // Arrange y Act
    render(<CabeceraPagina nombre="Usuarios" descripcion="Cuentas de administradores y conductores." />)

    // Assert
    expect(screen.getByRole('heading', { level: 1, name: 'Usuarios' })).toBeInTheDocument()
    expect(screen.getByText('Cuentas de administradores y conductores.')).toBeInTheDocument()
  })

  it('muestra el titular y las acciones cuando se pasan', () => {
    // Arrange y Act
    render(<CabeceraPagina nombre="Resumen" titular="Hay 5 anomalías activas." acciones={<button type="button">Paneles</button>} />)

    // Assert
    expect(screen.getByText('Hay 5 anomalías activas.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Paneles' })).toBeInTheDocument()
  })

  it('sin titular no deja un párrafo vacío', () => {
    // Arrange y Act
    const { container } = render(<CabeceraPagina nombre="Mapa" />)

    // Assert
    expect(container.querySelector('.titular')).toBeNull()
  })
})
