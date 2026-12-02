// Selector de tema del menú lateral (FR-054, diseño 2026-12): «Claro | Oscuro» como dos botones con `aria-pressed`
import { useSyncExternalStore } from 'react'
import { elegirTema, suscribirTema, temaActual } from '../tema/preferencia'
import type { Tema } from '../tema/modelo/tema'
import { Icono } from './Icono'

const OPCIONES: readonly { tema: Tema; texto: string; nombre: string; icono: 'sun' | 'moon' }[] = [
  { tema: 'claro', texto: 'Claro', nombre: 'Modo claro', icono: 'sun' },
  { tema: 'oscuro', texto: 'Oscuro', nombre: 'Modo oscuro', icono: 'moon' },
]

/**
 * A diferencia de [BotonTema] (un interruptor, en el acceso), aquí se elige: pulsar el tema que ya se ve no lo cambia.
 * Lee el mismo estado que el botón del acceso (`useSyncExternalStore`), así nunca se contradicen.
 */
export function SelectorTema() {
  const tema = useSyncExternalStore(suscribirTema, temaActual)
  return (
    <div className="selector-tema" role="group" aria-label="Tema">
      {OPCIONES.map((opcion) => (
        <button key={opcion.tema} type="button" aria-label={opcion.nombre} aria-pressed={tema === opcion.tema}
          onClick={() => elegirTema(opcion.tema)}>
          <Icono nombre={opcion.icono} tamano={14} />{opcion.texto}
        </button>
      ))}
    </div>
  )
}
