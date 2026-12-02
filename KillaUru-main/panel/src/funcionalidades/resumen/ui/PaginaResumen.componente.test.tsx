// T073 — PaginaResumen: 6 rótulos, «—», selector días, paneles técnicos, últimos cambios
import { describe, it, expect } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderizar } from '@/../pruebas/renderizar'
import { server } from '@/../pruebas/msw/servidor'
import { http, HttpResponse } from 'msw'
import { PaginaResumen } from './PaginaResumen'
import datosDashboard from '@/../pruebas/msw/datos/dashboard.json'

const BASE = import.meta.env.VITE_URL_API ?? 'https://api.killauru.pe'

describe('PaginaResumen', () => {
  it('muestra los 6 rótulos de indicadores', async () => {
    // Arrange y Act
    renderizar(<PaginaResumen />)

    // Assert
    await waitFor(() => {
      expect(screen.getByText('Eventos válidos (ayer)')).toBeTruthy()
      expect(screen.getByText('Conductores activos')).toBeTruthy()
      expect(screen.getByText('Dispositivos 24 h')).toBeTruthy()
      expect(screen.getByText('Cobertura')).toBeTruthy()
      expect(screen.getByText('Confirmación')).toBeTruthy()
      expect(screen.getByText('Reaparición')).toBeTruthy()
    })
  })

  it('valor null aparece como «—»', async () => {
    // Arrange
    server.use(
      http.get(`${BASE}/api/v1/dashboard/indicadores`, () =>
        HttpResponse.json({
          ultimoDiaCerrado: null,
          calculadoUtc: '2026-11-07T05:30:00Z',
          urlPanelesTecnicos: 'https://killauru.grafana.net/d/api',
          indicadores: {
            eventosDia: { valor: null, comparacion: null, variacion: null, unidad: 'eventos', serie: [] },
            conductoresActivos: { valor: 148, comparacion: 136, variacion: 12, unidad: 'cuentas', serie: [] },
            dispositivosDia: { valor: 203, comparacion: 207, variacion: -4, unidad: 'dispositivos', serie: [] },
            coberturaPct: { valor: 71.2, comparacion: 67.2, variacion: 4, unidad: '%', serie: [] },
            confirmacionPct: { valor: 64, comparacion: 63, variacion: 1, unidad: '%', serie: [] },
            reaparicionPct: { valor: 9, comparacion: 7, variacion: 2, unidad: '%', serie: [] },
          },
          eventosPorDia: [],
        }),
      ),
    )

    // Act
    renderizar(<PaginaResumen />)

    // Assert
    await waitFor(() => {
      expect(screen.getAllByText('—').length).toBeGreaterThanOrEqual(1)
    })
  })

  it('selector 7/14/30 envía el parámetro dias', async () => {
    // Arrange — los datos simulados del panel, guardando el periodo de cada consulta
    const periodos: string[] = []
    server.use(http.get(`${BASE}/api/v1/dashboard/indicadores`, ({ request }) => {
      periodos.push(new URL(request.url).searchParams.get('dias') ?? '')
      return HttpResponse.json(datosDashboard)
    }))
    renderizar(<PaginaResumen />)
    const user = userEvent.setup()
    const sieteDias = await screen.findByLabelText('7 días')

    // Act
    await user.click(sieteDias)

    // Assert — primero el periodo por defecto (14 d) y luego el elegido
    await waitFor(() => expect(periodos).toEqual(['14', '7']))
  })

  it('«Paneles técnicos» abre en otra pestaña con rel="noopener noreferrer"', async () => {
    // Arrange y Act
    renderizar(<PaginaResumen />)

    // Assert
    await waitFor(() => {
      const enlace = screen.getByRole('link', { name: /paneles técnicos/i })
      expect(enlace.getAttribute('target')).toBe('_blank')
      expect(enlace.getAttribute('rel')).toBe('noopener noreferrer')
    })
  })

  it('«Estado del servicio» no muestra cifras de disponibilidad', async () => {
    // Arrange y Act
    renderizar(<PaginaResumen />)

    // Assert
    await waitFor(() => {
      expect(screen.queryByText(/99,9/)).toBeNull()
      expect(screen.queryByText(/uptime/i)).toBeNull()
    })
  })

  it('últimos cambios muestra «sistema» cuando actorId es null', async () => {
    // Arrange y Act
    renderizar(<PaginaResumen />)

    // Assert
    await waitFor(() => {
      expect(screen.getAllByText('sistema').length).toBeGreaterThanOrEqual(1)
    })
  })

  // Diseño 2026-12: la cabecera tiene el nombre (h1), la fecha y un titular con el hallazgo; el periodo va arriba.
  it('la cabecera dice cuántas anomalías activas hay y cuál es la más grave', async () => {
    // Arrange
    const activas = [
      { type: 'Feature' as const, id: 'a', geometry: { type: 'Point' as const, coordinates: [-75, -13] as [number, number] },
        properties: { id: 'a', kmVia: 112.4, tipo: 'Bache' as const, severidad: 5 as const, persistencia: 'Persistente', ultimaDeteccionUtc: '2026-12-01T10:00:00Z', venceUtc: null, estado: 'Activa' as const } },
    ]

    // Act
    renderizar(<PaginaResumen activas={activas} hoy={new Date('2026-12-01T15:00:00Z')} />)

    // Assert
    expect(screen.getByRole('heading', { level: 1, name: 'Resumen' })).toBeInTheDocument()
    expect(screen.getByText('Hay 1 anomalía activa. Está en el km 112,4.')).toBeInTheDocument()
    expect(await screen.findByLabelText('7 días')).toBeInTheDocument()
  })

  it('error en indicadores no rompe el resto de la pantalla', async () => {
    // Arrange
    server.use(
      http.get(`${BASE}/api/v1/dashboard/indicadores`, () =>
        HttpResponse.json({ codigo: 'error_test' }, { status: 500 }),
      ),
    )

    // Act
    renderizar(<PaginaResumen />)

    // Assert
    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeTruthy()
    })
  })
})
