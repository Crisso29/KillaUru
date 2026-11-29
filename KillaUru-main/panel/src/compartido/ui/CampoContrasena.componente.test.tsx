// Campo de contraseña con botón para mostrarla u ocultarla (WCAG 4.1.2: nombre estable + aria-pressed)
import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { CampoContrasena } from './CampoContrasena'

function dibujar() {
  render(<CampoContrasena nombre="clave" etiqueta="Contraseña" autocompletar="current-password" valor="ClaveDelPanel" onCambiar={() => {}} />)
  return { campo: screen.getByLabelText('Contraseña'), boton: screen.getByRole('button', { name: 'Mostrar contraseña' }) }
}

describe('CampoContrasena', () => {
  it('empieza oculta: el texto no se ve y el botón no está presionado', () => {
    // Arrange y Act
    const { campo, boton } = dibujar()

    // Assert
    expect(campo.getAttribute('type')).toBe('password')
    expect(boton.getAttribute('aria-pressed')).toBe('false')
  })

  it('al pulsar el ojo se muestra la contraseña y el foco sigue en el botón', async () => {
    // Arrange
    const { campo, boton } = dibujar()

    // Act
    await userEvent.setup().click(boton)

    // Assert
    expect(campo.getAttribute('type')).toBe('text')
    expect(boton.getAttribute('aria-pressed')).toBe('true')
    expect(document.activeElement).toBe(boton)
  })

  it('al pulsar otra vez se vuelve a ocultar', async () => {
    // Arrange
    const { campo, boton } = dibujar()
    const usuario = userEvent.setup()

    // Act
    await usuario.click(boton)
    await usuario.click(boton)

    // Assert
    expect(campo.getAttribute('type')).toBe('password')
  })

  it('el botón no envía el formulario', async () => {
    // Arrange
    const { boton } = dibujar()

    // Act y Assert
    expect(boton.getAttribute('type')).toBe('button')
  })
})
