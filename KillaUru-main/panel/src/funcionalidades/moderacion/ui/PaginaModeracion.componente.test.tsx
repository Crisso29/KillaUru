// T065 — PaginaModeracion: pestañas, MantenerDescartada sin diálogo, pendientes solo lectura; diseño 2026-12 (cola y detalle)
import { describe, it, expect } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderizar } from '@/../pruebas/renderizar'
import { server } from '@/../pruebas/msw/servidor'
import { http, HttpResponse } from 'msw'
import { simulador } from '@/../pruebas/msw/simulador/estado'
import { PaginaModeracion } from './PaginaModeracion'

const BASE = import.meta.env.VITE_URL_API ?? 'https://api.killauru.pe'

describe('PaginaModeracion', () => {
  it('muestra las dos pestañas con contador', async () => {
    // Arrange y Act
    renderizar(<PaginaModeracion />)

    // Assert
    await waitFor(() => {
      expect(screen.getByRole('tab', { name: /por revisar/i })).toBeTruthy()
      expect(screen.getByRole('tab', { name: /esperan confirmación/i })).toBeTruthy()
    })
    await waitFor(() => {
      const tabPorRevisar = screen.getByRole('tab', { name: /por revisar/i })
      expect(tabPorRevisar.textContent).toMatch(/2/)
    })
  })

  it('la cabecera dice por dónde empezar', async () => {
    // Arrange y Act
    renderizar(<PaginaModeracion />)

    // Assert — diseño 2026-12: titular calculado con las dos listas
    expect(screen.getByRole('heading', { level: 1, name: 'Moderación' })).toBeInTheDocument()
    expect(await screen.findByText(/2 puntos descartados siguen recibiendo reportes\. Empieza por el km 290,5/)).toBeInTheDocument()
  })

  it('la cola muestra cada caso por km y el primero se abre con su decisión', async () => {
    // Arrange y Act
    renderizar(<PaginaModeracion />)

    // Assert — un solo par de botones: el del caso elegido
    expect(await screen.findByRole('button', { name: /Bache · km 290,5/ })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: /Hundimiento · km 310,0/ })).toHaveAttribute('aria-pressed', 'false')
    expect(await screen.findByRole('button', { name: 'Mantener descartada' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reabrir' })).toBeInTheDocument()
  })

  it('elegir otro caso lo abre en el detalle', async () => {
    // Arrange
    const user = userEvent.setup()
    renderizar(<PaginaModeracion />)
    const otro = await screen.findByRole('button', { name: /Hundimiento · km 310,0/ })

    // Act
    await user.click(otro)

    // Assert
    expect(otro).toHaveAttribute('aria-pressed', 'true')
    expect(await screen.findByRole('heading', { level: 2, name: 'Hundimiento' })).toBeInTheDocument()
  })

  it('Mantener descartada — POST sin diálogo', async () => {
    // Arrange — mantener no cambia nada visible para el conductor: no pide confirmación
    const acciones: string[] = []
    server.use(
      http.post(`${BASE}/api/v1/anomalies/:id/moderacion`, async ({ params, request }) => {
        acciones.push((await request.json() as { accion: string }).accion)
        // Contrato 003: la respuesta es el detalle completo (aquí, el mismo del simulador)
        return HttpResponse.json(simulador.detalle(String(params['id'])))
      }),
    )
    const user = userEvent.setup()
    renderizar(<PaginaModeracion />)
    const mantener = await screen.findByRole('button', { name: /mantener descartada/i })

    // Act
    await user.click(mantener)

    // Assert
    await waitFor(() => expect(acciones).toEqual(['MantenerDescartada']))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('Reabrir — abre diálogo de confirmación', async () => {
    // Arrange
    const user = userEvent.setup()
    renderizar(<PaginaModeracion />)
    const reabrir = await screen.findByRole('button', { name: /^reabrir$/i })

    // Act
    await user.click(reabrir)

    // Assert
    expect(await screen.findByRole('dialog')).toBeInTheDocument()
  })

  it('pestaña Esperan confirmación — solo lectura con Ver en el mapa', async () => {
    // Arrange
    const user = userEvent.setup()
    renderizar(<PaginaModeracion />)
    const pestana = await screen.findByRole('tab', { name: /esperan confirmación/i })

    // Act
    await user.click(pestana)

    // Assert
    expect(await screen.findByRole('link', { name: /ver en el mapa/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Bache · km 275,3/ })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.queryByRole('button', { name: /reabrir|mantener/i })).not.toBeInTheDocument()
  })

  it('lista vacía muestra texto de vacío', async () => {
    // Arrange
    server.use(
      http.get(`${BASE}/api/v1/moderacion/por-revisar`, () => HttpResponse.json([])),
    )

    // Act
    renderizar(<PaginaModeracion />)

    // Assert
    await waitFor(() =>
      expect(
        screen.getByText(/no hay anomalías descartadas que requieran revisión/i),
      ).toBeTruthy(),
    )
  })
})
