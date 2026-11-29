import { largoValido } from './contrasena'
import { recomendacionesCumplidas } from './requisitos'

/** 0 = no aceptable, 1 = aceptable, 2 = buena, 3 = muy buena, 4 = fuerte. */
export type NivelFuerza = 0 | 1 | 2 | 3 | 4

/** A partir de este largo una frase de paso ya es buena aunque solo tenga minúsculas (NIST SP 800-63B prioriza el largo). */
const LARGO_FRASE = 20
/** Largo que, junto con las tres recomendaciones, se considera fuerte. */
const LARGO_FUERTE = 16

/**
 * Fuerza orientativa de la contraseña. Solo informa: lo único que bloquea es el largo que exige el servidor (D13).
 * Fuera de 10–128 caracteres el nivel es 0, porque el servidor la rechazaría.
 */
export function nivelFuerza(clave: string): NivelFuerza {
  if (!largoValido(clave)) return 0
  const recomendaciones = recomendacionesCumplidas(clave)
  if (recomendaciones === 3 && clave.length >= LARGO_FUERTE) return 4
  // Una sola recomendación no sube de nivel (suele ser la mayúscula inicial); cada una adicional sí.
  const puntos = 1 + Math.max(recomendaciones - 1, 0) + (clave.length >= LARGO_FRASE ? 2 : 0)
  return Math.min(puntos, 3) as NivelFuerza
}
