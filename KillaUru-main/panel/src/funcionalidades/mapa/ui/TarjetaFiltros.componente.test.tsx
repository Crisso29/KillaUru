// Tarjeta flotante de filtros del mapa (diseño 2026-12, `.capas`): ruta, periodo, tipo, severidad y estados. AAA.
import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { filtrosDefecto } from '../modelo/filtros'
import { TarjetaFiltros } from './TarjetaFiltros'

const CUENTA = { Activa: 5, PendienteConfirmacion: 3, Expirada: 0, Reparada: 0, Descartada: 0 }

describe('TarjetaFiltros', () => {
  it('muestra la ruta y el tramo demo', () => {
    // Arrange y Act
    render(<TarjetaFiltros filtros={filtrosDefecto()} cuenta={CUENTA} onChange={() => {}} />)

    // Assert
    expect(screen.getByText('Pisco → Ayacucho')).toBeInTheDocument()
    expect(screen.getByText(/Tramo demo: km 268 a 335,073/)).toBeInTheDocument()
  })

  it('cada estado es un interruptor; los encendidos muestran cuántas hay', () => {
    // Arrange y Act
    render(<TarjetaFiltros filtros={filtrosDefecto()} cuenta={CUENTA} onChange={() => {}} />)

    // Assert
    expect(screen.getByRole('switch', { name: /Activa/ })).toBeChecked()
    expect(screen.getByRole('switch', { name: /Expirada/ })).not.toBeChecked()
    expect(screen.getByRole('switch', { name: 'Activa: 5' })).toBeInTheDocument()
  })

  it('encender «Expirada» pide también ese estado', async () => {
    // Arrange
    const onChange = vi.fn()
    render(<TarjetaFiltros filtros={filtrosDefecto()} cuenta={CUENTA} onChange={onChange} />)

    // Act
    await userEvent.click(screen.getByRole('switch', { name: /Expirada/ }))

    // Assert
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ estados: ['Activa', 'PendienteConfirmacion', 'Expirada'] }))
  })

  it('el periodo se elige con botones y el actual está marcado', async () => {
    // Arrange
    const onChange = vi.fn()
    render(<TarjetaFiltros filtros={filtrosDefecto()} cuenta={CUENTA} onChange={onChange} />)
    expect(screen.getByRole('button', { name: '7 días' })).toHaveAttribute('aria-pressed', 'true')

    // Act
    await userEvent.click(screen.getByRole('button', { name: '30 días' }))

    // Assert
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ periodo: '30d' }))
  })
})
