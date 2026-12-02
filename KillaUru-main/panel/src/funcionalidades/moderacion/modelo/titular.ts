// Titular de Moderación (diseño 2026-12): la frase de arriba dice por dónde empezar, con datos de las dos listas
import type { ElementoPendiente, ElementoPorRevisar } from '@/api/dtos/003-anomalias'
import { formatearKm } from '@/compartido/formato/km'

/**
 * El caso más urgente es el que más vehículos distintos reportaron en 7 días (RN-06: son ellos los que hacen
 * dudar del descarte); a igual cantidad, el del reporte más reciente.
 */
function masUrgente(lista: readonly ElementoPorRevisar[]): ElementoPorRevisar {
  return [...lista].sort((uno, otro) => otro.vehiculos7d - uno.vehiculos7d || otro.ultimaDeteccionUtc.localeCompare(uno.ultimaDeteccionUtc))[0]!
}

/** Una frase en lenguaje simple para la cabecera; nunca inventa: solo cuenta lo que traen las listas. */
export function titularModeracion(porRevisar: readonly ElementoPorRevisar[], pendientes: readonly ElementoPendiente[]): string {
  if (porRevisar.length > 0) {
    const primero = masUrgente(porRevisar)
    const cuantos = porRevisar.length === 1
      ? '1 punto descartado sigue recibiendo reportes. Está en'
      : `${porRevisar.length} puntos descartados siguen recibiendo reportes. Empieza por`
    return `${cuantos} el km ${formatearKm(primero.kmVia)}: lo reportaron ${primero.vehiculos7d} vehículos en 7 días.`
  }
  if (pendientes.length === 1) return 'Nada por revisar. 1 anomalía espera que un 2.º vehículo la confirme.'
  if (pendientes.length > 1) return `Nada por revisar. ${pendientes.length} anomalías esperan que un 2.º vehículo las confirme.`
  return 'No hay decisiones pendientes en el corredor.'
}
