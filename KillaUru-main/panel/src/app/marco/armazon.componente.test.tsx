import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { MenuLateral } from './MenuLateral'
import { iniciales } from '@/compartido/formato/iniciales'

// Armazón del panel (`.ops-nav`, `.av`): menú lateral e iniciales. Patrón AAA.
describe('Armazón del panel', () => {
  it.each([
    ['admin.operaciones@killauru.pe', 'AO'], // una letra por parte del nombre de usuario
    ['ops@killauru.pe', 'OP'], // una sola parte: sus dos primeras letras
  ])('las iniciales de %s → %s', (correo, esperado) => {
    // Arrange y Act
    const resultado = iniciales(correo)

    // Assert
    expect(resultado).toBe(esperado)
  })

  it('el menú marca la página actual y muestra cuántas esperan revisión', () => {
    // Arrange y Act
    render(<MemoryRouter initialEntries={['/moderacion']}><MenuLateral porRevisar={3} /></MemoryRouter>)

    // Assert
    const actual = screen.getByRole('link', { name: /Moderación/ })
    expect(actual.getAttribute('aria-current')).toBe('page')
    expect(screen.getByLabelText('3 por revisar')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Resumen' }).getAttribute('aria-current')).toBeNull()
  })
})
