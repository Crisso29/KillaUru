// T009: configuración global de pruebas
import '@testing-library/jest-dom'
import { expect, afterEach, beforeAll, afterAll } from 'vitest'
import { cleanup } from '@testing-library/react'
import { server } from './msw/servidor'
import { reiniciarSimulador } from './msw/simulador/estado'

// Extender expect con jest-dom y vitest-axe
import * as matchers from '@testing-library/jest-dom/matchers'
expect.extend(matchers)

// jsdom no dibuja: sin esto, cada pantalla de acceso llena la salida con «getContext not implemented». El fondo vivo
// recibe null y se queda con el paisaje fijo, igual que un navegador sin canvas
HTMLCanvasElement.prototype.getContext = (() => null) as typeof HTMLCanvasElement.prototype.getContext

// MSW: arrancar servidor antes de las pruebas
beforeAll(() => server.listen({ onUnhandledRequest: 'warn' }))
afterEach(() => {
  cleanup()
  server.resetHandlers()
  reiniciarSimulador() // la moderación de una prueba no cambia los datos de la siguiente
})
afterAll(() => server.close())
