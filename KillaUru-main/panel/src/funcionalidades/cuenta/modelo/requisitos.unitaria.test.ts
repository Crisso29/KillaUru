// Requisitos visibles al crear la contraseña: obligatorios = lo que exige el backend (D13: 10–128, ambas iguales)
import { describe, it, expect } from 'vitest'
import { evaluarRequisitos, requisitosCumplidos } from './requisitos'

describe('evaluarRequisitos — largo (valores límite de D13)', () => {
  it.each([
    [0, false],
    [9, false],
    [10, true], // mínimo permitido
    [128, true], // máximo permitido
    [129, false],
  ])('%i caracteres → «largo» cumple: %s', (largo, cumple) => {
    // Arrange
    const clave = 'a'.repeat(largo)

    // Act
    const largoOk = evaluarRequisitos(clave, clave).find((requisito) => requisito.id === 'largo')

    // Assert
    expect(largoOk?.cumple).toBe(cumple)
  })
})

describe('evaluarRequisitos — coincidencia', () => {
  it.each([
    ['iguales', 'ClaveDelPanel', 'ClaveDelPanel', true],
    ['distintas', 'ClaveDelPanel', 'ClaveDelPanel2', false],
    ['confirmación vacía', 'ClaveDelPanel', '', false],
    ['ambas vacías', '', '', false], // dos campos vacíos no «coinciden» todavía
  ])('%s → «coinciden» cumple: %s', (_caso, clave, confirmacion, cumple) => {
    // Arrange y Act
    const coinciden = evaluarRequisitos(clave, confirmacion).find((requisito) => requisito.id === 'coinciden')

    // Assert
    expect(coinciden?.cumple).toBe(cumple)
  })
})

describe('requisitosCumplidos', () => {
  it('solo es verdadero con largo válido y ambas iguales', () => {
    // Arrange
    const casos = [['ClaveDelPanel', 'ClaveDelPanel'], ['corta', 'corta'], ['ClaveDelPanel', 'Otra']] as const

    // Act
    const resultados = casos.map(([clave, confirmacion]) => requisitosCumplidos(evaluarRequisitos(clave, confirmacion)))

    // Assert
    expect(resultados).toEqual([true, false, false])
  })

  it('las recomendaciones no bloquean: minúsculas sin número ni símbolo cumplen', () => {
    // Arrange
    const clave = 'solominusculas'

    // Act
    const requisitos = evaluarRequisitos(clave, clave)

    // Assert
    expect(requisitosCumplidos(requisitos)).toBe(true)
    expect(requisitos.filter((requisito) => !requisito.obligatorio).every((requisito) => !requisito.cumple)).toBe(true)
  })
})

describe('evaluarRequisitos — recomendaciones', () => {
  it.each([
    ['mezcla', 'abcDEF', true],
    ['mezcla', 'abcdef', false],
    ['numero', 'clave7', true],
    ['numero', 'clave', false],
    ['simbolo', 'clave!', true],
    ['simbolo', 'clave ñ', true], // un espacio también cuenta (frases de paso)
    ['simbolo', 'claveÑ', false], // la ñ es letra, no símbolo
  ])('%s con «%s» → %s', (id, clave, cumple) => {
    // Arrange y Act
    const requisito = evaluarRequisitos(clave, clave).find((candidato) => candidato.id === id)

    // Assert
    expect(requisito?.cumple).toBe(cumple)
  })
})
