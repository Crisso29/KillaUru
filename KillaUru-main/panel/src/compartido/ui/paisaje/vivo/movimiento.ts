import { BACHES, Z_FINAL } from './estado'
import type { Luciernaga } from './ambiente'

/** Un bache que el auto acaba de «detectar»: se dibuja como anillos ocres que se abren. */
export interface Ping { z: number; x: number; inicio: number }

/** Dónde va el auto, si está esperando para volver a salir y cuánto se sacude tras un bache. */
export interface EstadoAuto { z: number; espera: number; golpe: number; tGolpe: number; pings: Ping[] }

const Z_SALIDA = 4.2
const PAUSA_ENTRE_PASADAS = 2.5

export const nuevoEstadoAuto = (): EstadoAuto => ({ z: 5, espera: 0, golpe: 0, tGolpe: 0, pings: [] })

/** Avanza el auto `dt` segundos: más rápido a lo lejos (para que no parezca detenido) y vuelve a salir al perderse. */
export function moverAuto(auto: EstadoAuto, dt: number, tiempo: number): void {
  auto.golpe *= Math.exp(-dt * 5)
  if (auto.espera > 0) {
    auto.espera -= dt
    if (auto.espera <= 0) auto.z = Z_SALIDA
    return
  }
  const antes = auto.z
  auto.z += dt * (5 + auto.z * 0.09)
  for (const bache of BACHES) {
    if (antes >= bache.z || auto.z < bache.z) continue
    auto.pings.push({ z: bache.z, x: bache.x, inicio: tiempo })
    auto.golpe = 1; auto.tGolpe = tiempo
  }
  if (auto.z > Z_FINAL) auto.espera = PAUSA_ENTRE_PASADAS
}

/** Al pasar el auto, las luciérnagas de ese tramo se alzan rápido; después bajan despacio. */
export function alzarLuciernaga(luciernaga: Luciernaga, zAuto: number, autoVisible: boolean, dt: number): void {
  const cerca = autoVisible ? Math.max(0, 1 - Math.abs(luciernaga.z - zAuto) / 3) : 0
  luciernaga.alza += (cerca * 1.6 - luciernaga.alza) * dt * (cerca > luciernaga.alza ? 2.2 : 0.25)
}
