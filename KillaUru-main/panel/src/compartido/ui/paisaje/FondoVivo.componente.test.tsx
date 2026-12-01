// Fondo vivo del acceso (2026-11-30): de inmediato se ve una foto quieta del mismo paisaje (no otro dibujo) y la
// animación entra encima con un fundido cuando termina de pintarse; si el navegador no tiene canvas, queda la foto
import { describe, it, expect, afterEach } from 'vitest'
import { render } from '@testing-library/react'
import { FondoVivo, modoDeTema } from './FondoVivo'

afterEach(() => { delete document.documentElement.dataset.theme })

describe('FondoVivo', () => {
  it('es decorativo: los lectores de pantalla lo saltan', () => {
    // Arrange y Act
    const { container } = render(<FondoVivo />)

    // Assert
    expect(container.querySelector('.fondo-vivo')).toHaveAttribute('aria-hidden', 'true')
  })

  it('muestra de inmediato la foto del mismo paisaje, no el dibujo anterior', () => {
    // Arrange
    document.documentElement.dataset.theme = 'dark'

    // Act
    const { container } = render(<FondoVivo />)

    // Assert
    expect(container.querySelector('img.fondo-vivo-foto')?.getAttribute('src')).toContain('noche')
    expect(container.querySelector('svg.fondo-andes')).not.toBeInTheDocument()
  })

  it('de día la foto es la del día', () => {
    // Arrange
    document.documentElement.dataset.theme = 'light'

    // Act
    const { container } = render(<FondoVivo />)

    // Assert
    expect(container.querySelector('img.fondo-vivo-foto')?.getAttribute('src')).toContain('dia')
  })

  it('deja el lienzo animado oculto hasta que esté listo', () => {
    // Arrange y Act (en las pruebas no hay canvas: el fondo se queda con la foto)
    const { container } = render(<FondoVivo />)

    // Assert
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
