// T105 — interruptor de modo claro y oscuro (FR-054)
import { useSyncExternalStore } from 'react'
import { elegirTema, suscribirTema, temaActual } from '../tema/preferencia'
import { temaOpuesto } from '../tema/modelo/tema'
import { Icono } from './Icono'

/**
 * Un interruptor con nombre fijo, «Modo oscuro», y `aria-pressed`: el lector de pantalla dice si está encendido.
 * Todos los botones de la página leen el mismo estado (`useSyncExternalStore`), así no se contradicen.
 */
export function BotonTema() {
  const tema = useSyncExternalStore(suscribirTema, temaActual)
  const oscuro = tema === 'oscuro'
  return (
    <button
      type="button"
      className="boton-tema"
      aria-label="Modo oscuro"
      aria-pressed={oscuro}
      title={oscuro ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
      onClick={() => elegirTema(temaOpuesto(tema))}
    >
      <Icono nombre={oscuro ? 'moon' : 'sun'} tamano={20} />
    </button>
  )
}
