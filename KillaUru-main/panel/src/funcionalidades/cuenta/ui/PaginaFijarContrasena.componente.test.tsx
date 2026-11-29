// T060 — PaginaFijarContrasena: restablecer/invitacion, 400 enlace_invalido, validación
import { describe, it, expect, afterEach } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderizar } from '@/../pruebas/renderizar'
import { server } from '@/../pruebas/msw/servidor'
import { http, HttpResponse } from 'msw'
import { PaginaFijarContrasena } from './PaginaFijarContrasena'

const BASE = import.meta.env.VITE_URL_API ?? 'https://api.killauru.pe'

afterEach(() => { window.location.hash = '' })

async function completarForm(clave = 'ClaveSegura1234', confirmacion?: string) {
  const user = userEvent.setup()
  await user.type(screen.getByLabelText(/nueva contraseña/i), clave)
  await user.type(screen.getByLabelText(/confirmar/i), confirmacion ?? clave)
  await user.click(screen.getByRole('button', { name: /guardar/i }))
}

describe('PaginaFijarContrasena — modo restablecer', () => {
  it('204 → "Tu contraseña cambió. Cerramos todas tus sesiones: vuelve a entrar."', async () => {
    // Arrange
    window.location.hash = '#token=tok-rest'
    renderizar(<PaginaFijarContrasena modo="restablecer" />)

    // Act
    await completarForm()

    // Assert
    await waitFor(() => {
      expect(screen.getByText(/contraseña cambió.*cerramos/i)).toBeTruthy()
    })
  })

  it('400 enlace_invalido → texto de error', async () => {
    // Arrange
    server.use(
      http.post(`${BASE}/api/v1/auth/fijar-contrasena`, () =>
        HttpResponse.json({ codigo: 'enlace_invalido' }, { status: 400 }),
      ),
    )
    window.location.hash = '#token=tok-vencido'
    renderizar(<PaginaFijarContrasena modo="restablecer" />)

    // Act
    await completarForm()

    // Assert
    await waitFor(() => {
      expect(screen.getByText(/no es válido o ya venció/i)).toBeTruthy()
    })
  })

  it('contraseñas no coinciden → error de validación', async () => {
    // Arrange
    window.location.hash = '#token=tok-rest'
    renderizar(<PaginaFijarContrasena modo="restablecer" />)

    // Act
    await completarForm('ClaveSegura1234', 'OtraDistinta1234')

    // Assert
    await waitFor(() => {
      expect(screen.getByText(/no coinciden/i)).toBeTruthy()
    })
  })
})

describe('PaginaFijarContrasena — requisitos con check', () => {
  it('marca cada requisito obligatorio a medida que se cumple', async () => {
    // Arrange
    window.location.hash = '#token=tok-inv'
    renderizar(<PaginaFijarContrasena modo="invitacion" />)
    const usuario = userEvent.setup()

    // Act
    await usuario.type(screen.getByLabelText(/nueva contraseña/i), 'ClaveSegura1234')
    await usuario.type(screen.getByLabelText(/confirmar/i), 'ClaveSegura1234')

    // Assert
    const requisitos = screen.getByRole('list', { name: /requisitos/i })
    expect(requisitos.querySelectorAll('[data-cumple="true"][data-obligatorio="true"]')).toHaveLength(2)
  })

  it('el medidor informa la fuerza con texto, no solo con color', async () => {
    // Arrange
    window.location.hash = '#token=tok-inv'
    renderizar(<PaginaFijarContrasena modo="invitacion" />)

    // Act
    await userEvent.setup().type(screen.getByLabelText(/nueva contraseña/i), 'Abcdefghijklm1!x')

    // Assert
    expect(screen.getByRole('meter', { name: /fuerza/i }).getAttribute('aria-valuetext')).toBe('Fuerte')
  })
})

describe('PaginaFijarContrasena — modo invitacion', () => {
  it('204 → "Tu cuenta está lista. Ya puedes iniciar sesión."', async () => {
    // Arrange
    window.location.hash = '#token=tok-inv'
    renderizar(<PaginaFijarContrasena modo="invitacion" />)

    // Act
    await completarForm()

    // Assert
    await waitFor(() => {
      expect(screen.getByText(/cuenta está lista/i)).toBeTruthy()
    })
  })
})
