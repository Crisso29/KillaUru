// T061 — textos UI del módulo cuenta (US8)
import type { IdRequisito } from './modelo/requisitos'
import type { NivelFuerza } from './modelo/fuerza'

export const TEXTOS_CUENTA = {
  verificandoTitulo: 'Verificando tu correo…',
  verificadoOk: 'Listo, tu correo está verificado.',
  enlaceInvalido: 'El enlace no es válido o ya venció. Pide uno nuevo desde la app.',
  fijarContrasena: 'Nueva contraseña',
  descripcionFijar: 'Elige una contraseña que no uses en otro sitio.',
  confirmarContrasena: 'Confirmar contraseña',
  guardar: 'Guardar contraseña',
  guardando: 'Guardando…',
  okRestablecer: 'Tu contraseña cambió. Cerramos todas tus sesiones: vuelve a entrar.',
  okInvitacion: 'Tu cuenta está lista. Ya puedes iniciar sesión.',
  errorNoCoinciden: 'Las contraseñas no coinciden.',
  errorDatosInvalidos: 'La contraseña no cumple los requisitos (10–128 caracteres).',
  iniciaSesion: 'Ir al inicio de sesión',
  tituloRequisitos: 'Requisitos de la contraseña',
  tituloObligatorios: 'Para guardarla',
  tituloRecomendados: 'Para hacerla más fuerte (opcional)',
  etiquetaMedidor: 'Fuerza de la contraseña',
} as const

/** Texto de cada requisito; el check lo pone la lista según `cumple`. */
export const TEXTO_REQUISITO: Record<IdRequisito, string> = {
  largo: 'Entre 10 y 128 caracteres',
  coinciden: 'Las dos contraseñas coinciden',
  mezcla: 'Mayúsculas y minúsculas',
  numero: 'Al menos un número',
  simbolo: 'Un símbolo o un espacio (sirven las frases)',
}

/** Nombre de cada nivel del medidor: el color nunca va solo (WCAG 1.4.1). */
export const NOMBRE_FUERZA: Record<NivelFuerza, string> = {
  0: 'Aún no cumple los requisitos',
  1: 'Aceptable',
  2: 'Buena',
  3: 'Muy buena',
  4: 'Fuerte',
}
