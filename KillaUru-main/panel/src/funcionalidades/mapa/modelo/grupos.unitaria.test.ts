// T110 — grupos de anomalías cercanas: el nombre de su ícono lleva la severidad más alta y la cantidad (FR-056)
import { describe, it, expect } from 'vitest'
import { claveGrupo, leerClaveGrupo, esClaveGrupo } from './grupos'

describe('claveGrupo / leerClaveGrupo', () => {
  it('ida y vuelta: severidad más alta y cantidad abreviada', () => {
    // Arrange
    const clave = claveGrupo(4, '1.2k')

    // Act
    const leida = leerClaveGrupo(clave)

    // Assert
    expect(clave).toBe('grupo-4-1.2k')
    expect(leida).toEqual({ severidad: 4, cantidad: '1.2k' })
  })

  it.each(['lleno-4', 'grupo-9-3', 'grupo-0-3', 'grupo-3-', 'grupo-3-<b>', 'grupo-x-3'])(
    'no reconoce %s como grupo', (clave) => {
      // Arrange — íconos de anomalía y nombres que no salen de la capa de grupos

      // Act
      const leida = leerClaveGrupo(clave)

      // Assert
      expect(leida).toBeNull()
    },
  )

  it('distingue los íconos de grupo de los de anomalía', () => {
    // Arrange
    const claves = ['grupo-2-15', 'lleno-2', 'punteado-5']

    // Act
    const deGrupo = claves.filter(esClaveGrupo)

    // Assert
    expect(deGrupo).toEqual(['grupo-2-15'])
  })
})
