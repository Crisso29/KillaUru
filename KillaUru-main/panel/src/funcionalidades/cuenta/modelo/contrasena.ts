// T061 — validaciones de contraseña para fijar-contrasena (10–128 chars, FR-014; 003 D13)

/** Largo mínimo que exige el servidor (`Identidad:ContrasenaMinima`, RF-21, D13). */
export const LARGO_MINIMO = 10
/** Largo máximo que exige el servidor (`Identidad:ContrasenaMaxima`, D13, NIST SP 800-63B). */
export const LARGO_MAXIMO = 128

export function largoValido(contrasena: string): boolean {
  return contrasena.length >= LARGO_MINIMO && contrasena.length <= LARGO_MAXIMO
}

export function validarContrasena(contrasena: string): string | null {
  if (contrasena.length < LARGO_MINIMO) return `La contraseña debe tener al menos ${LARGO_MINIMO} caracteres.`
  if (contrasena.length > LARGO_MAXIMO) return `La contraseña no puede superar ${LARGO_MAXIMO} caracteres.`
  return null
}

export function validarConfirmacion(contrasena: string, confirmacion: string): string | null {
  if (contrasena !== confirmacion) return 'Las contraseñas no coinciden.'
  return null
}
