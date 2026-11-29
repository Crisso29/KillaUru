// T104 — tema elegido en este navegador (FR-054)
import { ATRIBUTO_TEMA, temaDeAtributo, temaGuardadoValido, temaVisible, type Tema } from './modelo/tema'

/**
 * Única clave que el panel guarda en `localStorage`, y su único valor posible es «claro» u «oscuro»: no es un dato
 * personal ni de sesión, así que FR-006 no lo prohíbe. ESLint permite `localStorage` solo en este archivo.
 */
export const CLAVE_TEMA = 'ku-tema'
const CONSULTA_OSCURO = '(prefers-color-scheme: dark)'
const avisos = new Set<() => void>()

/** El atributo de la página es la verdad: así el cambio vale aunque el navegador no deje guardar (modo privado). */
export function temaActual(): Tema {
  const elegido = temaDeAtributo(document.documentElement.dataset.theme)
  return temaVisible(elegido, window.matchMedia?.(CONSULTA_OSCURO).matches ?? false)
}

/** Al arrancar: si la persona eligió antes, se aplica; si no, las hojas de estilo siguen al sistema. */
export function aplicarTemaGuardado(): void {
  const guardado = leerGuardado()
  if (guardado) document.documentElement.dataset.theme = ATRIBUTO_TEMA[guardado]
}

export function elegirTema(tema: Tema): void {
  document.documentElement.dataset.theme = ATRIBUTO_TEMA[tema]
  guardar(tema)
  avisos.forEach((aviso) => aviso())
}

/** Avisa cuando cambia lo que se ve: por el botón o porque el sistema pasó a claro u oscuro. */
export function suscribirTema(aviso: () => void): () => void {
  const consulta = window.matchMedia?.(CONSULTA_OSCURO)
  avisos.add(aviso)
  consulta?.addEventListener('change', aviso)
  return () => {
    avisos.delete(aviso)
    consulta?.removeEventListener('change', aviso)
  }
}

function leerGuardado(): Tema | null {
  try {
    return temaGuardadoValido(localStorage.getItem(CLAVE_TEMA))
  } catch {
    return null
  }
}

function guardar(tema: Tema): void {
  try {
    localStorage.setItem(CLAVE_TEMA, tema)
  } catch {
    // Sin permiso para guardar: el tema vale solo en esta visita
  }
}
