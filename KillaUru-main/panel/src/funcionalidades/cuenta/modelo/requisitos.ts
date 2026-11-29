import { largoValido } from './contrasena'

/**
 * Requisitos que la pantalla de nueva contraseña muestra con un check.
 * - Obligatorios: exactamente lo que exige el servidor (003 D13: 10–128 caracteres) y que ambas coincidan. El panel no
 *   inventa reglas que el backend no aplica: el servidor decide (constitución VI).
 * - Recomendaciones: orientan sin bloquear. NIST SP 800-63B desaconseja obligar reglas de composición.
 */
export type IdRequisito = 'largo' | 'coinciden' | 'mezcla' | 'numero' | 'simbolo'

export interface Requisito {
  id: IdRequisito
  obligatorio: boolean
  cumple: boolean
}

/** Mayúscula y minúscula, incluidas las letras con tilde y la ñ. */
const tieneMezcla = (clave: string) => /\p{Lu}/u.test(clave) && /\p{Ll}/u.test(clave)
const tieneNumero = (clave: string) => /\p{Nd}/u.test(clave)
/** Cualquier carácter que no sea letra ni número; el espacio cuenta, para premiar las frases de paso. */
const tieneSimbolo = (clave: string) => /[^\p{L}\p{Nd}]/u.test(clave)

export function evaluarRequisitos(clave: string, confirmacion: string): Requisito[] {
  return [
    { id: 'largo', obligatorio: true, cumple: largoValido(clave) },
    { id: 'coinciden', obligatorio: true, cumple: clave !== '' && clave === confirmacion },
    { id: 'mezcla', obligatorio: false, cumple: tieneMezcla(clave) },
    { id: 'numero', obligatorio: false, cumple: tieneNumero(clave) },
    { id: 'simbolo', obligatorio: false, cumple: tieneSimbolo(clave) },
  ]
}

export function requisitosCumplidos(requisitos: readonly Requisito[]): boolean {
  return requisitos.filter((requisito) => requisito.obligatorio).every((requisito) => requisito.cumple)
}

/** Cuántas recomendaciones cumple la clave (0 a 3); lo usa el medidor de fuerza. */
export function recomendacionesCumplidas(clave: string): number {
  return [tieneMezcla, tieneNumero, tieneSimbolo].filter((cumple) => cumple(clave)).length
}
