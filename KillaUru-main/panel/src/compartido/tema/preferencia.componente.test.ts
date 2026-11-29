// T104 — preferencia de tema en el navegador: se aplica, se recuerda y avisa (FR-054)
import { describe, it, expect, vi, afterEach } from 'vitest'
import { aplicarTemaGuardado, elegirTema, suscribirTema, temaActual, CLAVE_TEMA } from './preferencia'

afterEach(() => {
  localStorage.clear()
  delete document.documentElement.dataset.theme
})

describe('preferencia de tema', () => {
  it('sin elección y sin preferencia del sistema, se ve claro y no fija atributo', () => {
    // Arrange y Act
    aplicarTemaGuardado()

    // Assert
    expect(temaActual()).toBe('claro')
    expect(document.documentElement.dataset.theme).toBeUndefined()
  })

  it('elegir oscuro cambia la página y guarda solo «oscuro»', () => {
    // Arrange y Act
    elegirTema('oscuro')

    // Assert
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(temaActual()).toBe('oscuro')
    expect({ ...localStorage }).toEqual({ [CLAVE_TEMA]: 'oscuro' })
  })

  it('al volver a abrir, aplica lo elegido antes', () => {
    // Arrange
    localStorage.setItem(CLAVE_TEMA, 'oscuro')

    // Act
    aplicarTemaGuardado()

    // Assert
    expect(document.documentElement.dataset.theme).toBe('dark')
  })

  it('un valor guardado ajeno se ignora', () => {
    // Arrange
    localStorage.setItem(CLAVE_TEMA, 'rojo')

    // Act
    aplicarTemaGuardado()

    // Assert
    expect(document.documentElement.dataset.theme).toBeUndefined()
  })

  it('si el navegador no deja guardar, el cambio vale igual en esta visita', () => {
    // Arrange
    const guardar = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('modo privado') })

    // Act
    elegirTema('oscuro')

    // Assert
    expect(temaActual()).toBe('oscuro')
    guardar.mockRestore()
  })

  it('avisa a quien escucha y deja de avisar al desuscribirse', () => {
    // Arrange
    const aviso = vi.fn()
    const desuscribir = suscribirTema(aviso)

    // Act
    elegirTema('oscuro')
    desuscribir()
    elegirTema('claro')

    // Assert
    expect(aviso).toHaveBeenCalledTimes(1)
  })
})
