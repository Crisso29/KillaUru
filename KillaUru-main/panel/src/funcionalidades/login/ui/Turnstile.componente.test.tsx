// Turnstile: el desafío llega al formulario que está en pantalla aunque el login se haya montado dos veces
// mientras el script cargaba (antes, el aviso de carga iba al primer montaje, ya desmontado, y «Entrar» no se activaba)
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render } from '@testing-library/react'
import { Turnstile } from './Turnstile'
import * as turno from '@/compartido/ui/paisaje/turno'

/** Turnstile de prueba: al dibujar el widget entrega un token al instante. */
function cargarTurnstileFalso() {
  window.turnstile = {
    render: (_contenedor, opciones) => { opciones.callback('token-prueba'); return 'w1' },
    reset: () => {},
  }
  window.onTurnstileLoad?.()
}

afterEach(() => {
  vi.restoreAllMocks()
  document.getElementById('turnstile-script')?.remove()
  delete window.turnstile
  delete window.onTurnstileLoad
})

describe('Turnstile', () => {
  it('entrega el token cuando el script termina de cargar', () => {
    // Arrange
    const onToken = vi.fn()
    render(<Turnstile onToken={onToken} resetRef={{ current: null }} />)

    // Act
    cargarTurnstileFalso()

    // Assert
    expect(onToken).toHaveBeenCalledWith('token-prueba')
  })

  it('si el login se vuelve a montar mientras carga el script, el token llega al montaje nuevo', () => {
    // Arrange — primer montaje pide el script; se desmonta antes de que cargue y se monta otro
    const primero = render(<Turnstile onToken={vi.fn()} resetRef={{ current: null }} />)
    primero.unmount()
    const onTokenNuevo = vi.fn()
    render(<Turnstile onToken={onTokenNuevo} resetRef={{ current: null }} />)

    // Act
    cargarTurnstileFalso()

    // Assert
    expect(onTokenNuevo).toHaveBeenCalledWith('token-prueba')
  })

  it('el script se agrega una sola vez aunque haya dos montajes', () => {
    // Arrange y Act
    render(<Turnstile onToken={vi.fn()} resetRef={{ current: null }} />).unmount()
    render(<Turnstile onToken={vi.fn()} resetRef={{ current: null }} />)

    // Assert
    expect(document.querySelectorAll('#turnstile-script')).toHaveLength(1)
  })
})

describe('Turnstile con prioridad sobre el paisaje', () => {
  it('al montarse pide prioridad, y la suelta apenas entrega el token', () => {
    // Arrange
    const soltar = vi.fn()
    vi.spyOn(turno, 'pedirPrioridad').mockReturnValue(soltar)
    render(<Turnstile onToken={vi.fn()} resetRef={{ current: null }} />)
    const antes = soltar.mock.calls.length

    // Act
    cargarTurnstileFalso()

    // Assert
    expect(turno.pedirPrioridad).toHaveBeenCalledTimes(1)
    expect(antes).toBe(0)
    expect(soltar).toHaveBeenCalled()
  })

  it('si se desmonta antes de terminar, suelta la prioridad (el paisaje no queda esperando)', () => {
    // Arrange
    const soltar = vi.fn()
    vi.spyOn(turno, 'pedirPrioridad').mockReturnValue(soltar)
    const montado = render(<Turnstile onToken={vi.fn()} resetRef={{ current: null }} />)

    // Act
    montado.unmount()

    // Assert
    expect(soltar).toHaveBeenCalled()
  })
})
