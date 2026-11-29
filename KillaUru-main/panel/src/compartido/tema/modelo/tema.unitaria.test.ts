// T103 — reglas puras del tema: qué se ve según lo elegido y el sistema (FR-054)
import { describe, it, expect } from 'vitest'
import { temaDeAtributo, temaGuardadoValido, temaOpuesto, temaVisible, ATRIBUTO_TEMA } from './tema'

describe('temaVisible', () => {
  it('sin elección, sigue al sistema en oscuro', () => {
    // Arrange
    const elegido = null

    // Act
    const tema = temaVisible(elegido, true)

    // Assert
    expect(tema).toBe('oscuro')
  })

  it('sin elección, sigue al sistema en claro', () => {
    // Arrange y Act
    const tema = temaVisible(null, false)

    // Assert
    expect(tema).toBe('claro')
  })

  it('lo elegido manda sobre el sistema', () => {
    // Arrange y Act
    const tema = temaVisible('claro', true)

    // Assert
    expect(tema).toBe('claro')
  })
})

describe('temaOpuesto', () => {
  it.each([['claro', 'oscuro'], ['oscuro', 'claro']] as const)('de %s pasa a %s', (actual, esperado) => {
    // Arrange y Act
    const siguiente = temaOpuesto(actual)

    // Assert
    expect(siguiente).toBe(esperado)
  })
})

describe('temaGuardadoValido', () => {
  it.each(['claro', 'oscuro'] as const)('acepta «%s»', (valor) => {
    // Arrange y Act
    const tema = temaGuardadoValido(valor)

    // Assert
    expect(tema).toBe(valor)
  })

  it.each([null, '', 'dark', 'sistema', '<script>'])('descarta %s: el navegador puede traer cualquier cosa', (valor) => {
    // Arrange y Act
    const tema = temaGuardadoValido(valor)

    // Assert
    expect(tema).toBeNull()
  })
})

describe('temaDeAtributo y ATRIBUTO_TEMA', () => {
  it('ida y vuelta entre el tema y el atributo data-theme de las hojas de estilo', () => {
    // Arrange y Act
    const vuelta = (['claro', 'oscuro'] as const).map((tema) => temaDeAtributo(ATRIBUTO_TEMA[tema]))

    // Assert
    expect(vuelta).toEqual(['claro', 'oscuro'])
  })

  it('sin atributo no hay elección', () => {
    // Arrange y Act
    const tema = temaDeAtributo(undefined)

    // Assert
    expect(tema).toBeNull()
  })
})
