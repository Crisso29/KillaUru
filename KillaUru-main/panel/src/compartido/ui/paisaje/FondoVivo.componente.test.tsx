// Fondo vivo del acceso (2026-11-30): el paisaje animado entra con un fundido cuando termina de pintarse; mientras
// tanto (o si el navegador no tiene canvas) se ve el paisaje fijo, así el login nunca espera ni queda en blanco
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render } from '@testing-library/react'
import { FondoVivo, modoDeTema } from './FondoVivo'

afterEach(() => vi.restoreAllMocks())

describe('FondoVivo', () => {
  it('es decorativo: los lectores de pantalla lo saltan', () => {
    // Arrange y Act
    const { container } = render(<FondoVivo />)

    // Assert
    expect(container.querySelector('.fondo-vivo')).toHaveAttribute('aria-hidden', 'true')
  })

  it('muestra el paisaje fijo de inmediato y deja el lienzo oculto hasta que esté listo', () => {
    // Arrange
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)

    // Act
    const { container } = render(<FondoVivo />)

    // Assert
    expect(container.querySelector('svg.fondo-andes')).toBeInTheDocument()
    expect(container.querySelector('canvas.fondo-vivo-lienzo')).toHaveAttribute('data-listo', 'false')
  })
})

describe('modoDeTema', () => {
  it('el tema oscuro es la noche y el claro es el día', () => {
    // Arrange y Act
    const modos = [modoDeTema('oscuro'), modoDeTema('claro')]

    // Assert
    expect(modos).toEqual(['noche', 'dia'])
  })
})
