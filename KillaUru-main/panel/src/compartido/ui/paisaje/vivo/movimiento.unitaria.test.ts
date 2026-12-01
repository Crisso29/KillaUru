// Fondo vivo del acceso: el auto recorre la vía, «detecta» los baches al pasar y las luciérnagas se alzan a su paso
import { describe, it, expect } from 'vitest'
import { BACHES, Z_FINAL } from './estado'
import { alzarLuciernaga, moverAuto, nuevoEstadoAuto } from './movimiento'

const PRIMER_BACHE = BACHES[0].z

describe('moverAuto', () => {
  it('el auto avanza por la vía con el tiempo', () => {
    // Arrange
    const auto = nuevoEstadoAuto()
    const antes = auto.z

    // Act
    moverAuto(auto, 0.5, 0.5)

    // Assert
    expect(auto.z).toBeGreaterThan(antes)
  })

  it('al pasar sobre un bache lo detecta una sola vez: anillo en ese punto y sacudida', () => {
    // Arrange
    const auto = { ...nuevoEstadoAuto(), z: PRIMER_BACHE - 0.1 }

    // Act
    moverAuto(auto, 0.05, 3)
    moverAuto(auto, 0.05, 3.05)

    // Assert
    expect(auto.pings).toEqual([{ z: PRIMER_BACHE, x: BACHES[0].x, inicio: 3 }])
    expect(auto.golpe).toBeGreaterThan(0.5)
  })

  it('la sacudida se apaga sola', () => {
    // Arrange
    const auto = { ...nuevoEstadoAuto(), z: 6, golpe: 1 }

    // Act
    moverAuto(auto, 1, 1)

    // Assert
    expect(auto.golpe).toBeLessThan(0.01)
  })

  it('al perderse a lo lejos espera un momento y vuelve a salir desde abajo', () => {
    // Arrange
    const auto = { ...nuevoEstadoAuto(), z: Z_FINAL - 0.01 }

    // Act
    moverAuto(auto, 0.05, 10)
    const esperando = auto.espera > 0
    for (let paso = 0; paso < 60; paso++) moverAuto(auto, 0.05, 10 + paso * 0.05)

    // Assert
    expect(esperando).toBe(true)
    expect(auto.espera).toBeLessThanOrEqual(0)
    expect(auto.z).toBeLessThan(10)
  })
})

describe('alzarLuciernaga', () => {
  const luciernaga = (prof: number) => ({ z: prof, lado: 1, dist: 4, y0: 1, fase: 0, frec: 1, deriva: 0, alza: 0 })

  it('se alza cuando el auto pasa a su lado', () => {
    // Arrange
    const cerca = luciernaga(20)

    // Act
    alzarLuciernaga(cerca, 20, true, 0.5)

    // Assert
    expect(cerca.alza).toBeGreaterThan(0.5)
  })

  it('no se mueve si el auto está lejos o no se ve', () => {
    // Arrange
    const lejos = luciernaga(40), oculto = luciernaga(20)

    // Act
    alzarLuciernaga(lejos, 10, true, 0.5)
    alzarLuciernaga(oculto, 20, false, 0.5)

    // Assert
    expect(lejos.alza).toBe(0)
    expect(oculto.alza).toBe(0)
  })

  it('después de que pasa el auto, baja más despacio de lo que subió', () => {
    // Arrange
    const sube = luciernaga(20), baja = { ...luciernaga(20), alza: 1.6 }

    // Act
    alzarLuciernaga(sube, 20, true, 0.2)
    alzarLuciernaga(baja, 60, true, 0.2)

    // Assert
    expect(sube.alza).toBeGreaterThan(1.6 - baja.alza)
  })
})
