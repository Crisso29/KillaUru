// T103 — reglas del tema del panel (FR-054): sin navegador, solo decisiones

export type Tema = 'claro' | 'oscuro'

/** Valor del atributo `data-theme` que leen `tokens.css` y `acceso.css`. */
export const ATRIBUTO_TEMA: Record<Tema, 'light' | 'dark'> = { claro: 'light', oscuro: 'dark' }

/** Lo que se ve: lo que eligió la persona o, si no eligió, lo que pide el sistema operativo. */
export function temaVisible(elegido: Tema | null, sistemaOscuro: boolean): Tema {
  return elegido ?? (sistemaOscuro ? 'oscuro' : 'claro')
}

export function temaOpuesto(tema: Tema): Tema {
  return tema === 'claro' ? 'oscuro' : 'claro'
}

/** Lo guardado en el navegador puede ser cualquier texto: solo vale un tema conocido. */
export function temaGuardadoValido(valor: string | null): Tema | null {
  return valor === 'claro' || valor === 'oscuro' ? valor : null
}

export function temaDeAtributo(valor: string | undefined): Tema | null {
  if (valor === ATRIBUTO_TEMA.oscuro) return 'oscuro'
  if (valor === ATRIBUTO_TEMA.claro) return 'claro'
  return null
}
