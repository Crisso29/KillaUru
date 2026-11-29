// T105 — botón para pasar de modo claro a oscuro y volver (FR-054)
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { BotonTema } from './BotonTema'

afterEach(() => {
  localStorage.clear()
  delete document.documentElement.dataset.theme
})

describe('BotonTema', () => {
  it('es un interruptor «Modo oscuro» apagado cuando se ve claro', () => {
    // Arrange y Act
    render(<BotonTema />)

    // Assert
    expect(screen.getByRole('button', { name: 'Modo oscuro' })).toHaveAttribute('aria-pressed', 'false')
  })

  it('al pulsarlo pasa a oscuro y queda encendido', async () => {
    // Arrange
    render(<BotonTema />)
    const boton = screen.getByRole('button', { name: 'Modo oscuro' })

    // Act
    await userEvent.click(boton)

    // Assert
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(boton).toHaveAttribute('aria-pressed', 'true')
  })

  it('al pulsarlo otra vez vuelve a claro', async () => {
    // Arrange
    render(<BotonTema />)
    const boton = screen.getByRole('button', { name: 'Modo oscuro' })
    await userEvent.click(boton)

    // Act
    await userEvent.click(boton)

    // Assert
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(boton).toHaveAttribute('aria-pressed', 'false')
  })

  it('dos botones en pantalla (acceso y barra) muestran el mismo estado', async () => {
    // Arrange
    render(<><BotonTema /><BotonTema /></>)
    const botones = screen.getAllByRole('button', { name: 'Modo oscuro' })

    // Act
    await userEvent.click(botones[0]!)

    // Assert
    expect(botones[1]).toHaveAttribute('aria-pressed', 'true')
  })
})
