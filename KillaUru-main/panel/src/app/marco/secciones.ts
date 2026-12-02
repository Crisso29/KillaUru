import type { NombreIcono } from '@/compartido/ui'

/** Una entrada del menú lateral: ruta, texto e ícono del prototipo (`NAV` de killauru-diseno.html). */
export interface Seccion {
  ruta: string
  texto: string
  icono: NombreIcono
}

/** Menú del panel en dos grupos, en el orden del diseño 2026-12 (Operación y Administración). */
export const GRUPOS: readonly { titulo: string; secciones: readonly Seccion[] }[] = [
  {
    titulo: 'Operación',
    secciones: [
      { ruta: '/resumen', texto: 'Resumen', icono: 'home' },
      { ruta: '/mapa', texto: 'Mapa', icono: 'map' },
      { ruta: '/moderacion', texto: 'Moderación', icono: 'flag' },
    ],
  },
  {
    titulo: 'Administración',
    secciones: [
      { ruta: '/usuarios', texto: 'Usuarios', icono: 'users' },
      { ruta: '/auditoria', texto: 'Auditoría', icono: 'log' },
      { ruta: '/exportacion', texto: 'Exportaciones', icono: 'file' },
    ],
  },
]
