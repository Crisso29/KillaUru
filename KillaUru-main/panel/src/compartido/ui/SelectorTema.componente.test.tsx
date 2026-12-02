// Selector «Claro | Oscuro» del menú lateral (FR-054, diseño 2026-12): dos botones, uno encendido. Patrón AAA.
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SelectorTema } from './SelectorTema'
import { BotonTema } from './BotonTema'

afterEach(() => {
  localStorage.clear()
  delete document.documentElement.dataset.theme
})

describe('SelectorTema', () => {
  it('cuando se ve claro, «Modo claro» está encendido y «Modo oscuro» apagado', () => {
    // Arrange y Act
    render(<SelectorTema />)

    // Assert
    expect(screen.getByRole('button', { name: 'Modo claro' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Modo oscuro' })).toHaveAttribute('aria-pressed', 'false')
  })

  it('«Modo oscuro» pasa a oscuro y lo guarda', async () => {
    // Arrange
    render(<SelectorTema />)

    // Act
    await userEvent.click(screen.getByRole('button', { name: 'Modo oscuro' }))

    // Assert
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(localStorage.getItem('ku-tema')).toBe('oscuro')
    expect(screen.getByRole('button', { name: 'Modo oscuro' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('pulsar el tema que ya se ve no lo cambia (no es un interruptor)', async () => {
    // Arrange
    render(<SelectorTema />)
    await userEvent.click(screen.getByRole('button', { name: 'Modo oscuro' }))

    // Act
    await userEvent.click(screen.getByRole('button', { name: 'Modo oscuro' }))

    // Assert
    expect(document.documentElement.dataset.theme).toBe('dark')
  })

  it('muestra el mismo estado que el botón del acceso', async () => {
    // Arrange
    render(<><BotonTema /><SelectorTema /></>)
    const [botonAcceso] = screen.getAllByRole('button', { name: 'Modo oscuro' })

    // Act
    await userEvent.click(botonAcceso!)

    // Assert
    expect(screen.getByRole('button', { name: 'Modo claro' })).toHaveAttribute('aria-pressed', 'false')
  })
})
