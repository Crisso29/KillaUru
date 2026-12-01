import { useEffect, useRef, useState, useSyncExternalStore, type RefObject } from 'react'
import { suscribirTema, temaActual } from '../../tema/preferencia'
import type { Tema } from '../../tema/modelo/tema'
import { FondoAndes } from './FondoAndes'
import type { FondoEnMarcha } from './vivo/motor'
import type { Modo } from './vivo/paletas'

export const modoDeTema = (tema: Tema): Modo => (tema === 'oscuro' ? 'noche' : 'dia')

/**
 * Fondo de las pantallas de acceso: el paisaje fijo (SVG) se ve de inmediato y, encima, el paisaje animado entra con
 * un fundido cuando termina de pintarse. Así el formulario nunca espera. Sigue al tema: oscuro es noche y claro es día.
 * Es decorativo (`aria-hidden`).
 */
export function FondoVivo() {
  const lienzo = useRef<HTMLCanvasElement>(null)
  const listo = usePaisajeAnimado(lienzo, modoDeTema(useSyncExternalStore(suscribirTema, temaActual)))
  return (
    <div className="fondo-vivo" aria-hidden="true">
      <FondoAndes />
      <canvas ref={lienzo} className="fondo-vivo-lienzo" data-listo={listo ? 'true' : 'false'} />
    </div>
  )
}

/** Arranca el paisaje una sola vez, le pasa los cambios de tema y lo apaga al salir. Devuelve si ya se puede mostrar. */
function usePaisajeAnimado(lienzo: RefObject<HTMLCanvasElement | null>, modo: Modo): boolean {
  const fondo = useRef<FondoEnMarcha | null>(null)
  const [listo, setListo] = useState(false)
  useEffect(() => {
    let activo = true
    // El código del paisaje animado llega en un archivo aparte, después de que el formulario ya se ve
    void import('./vivo/motor').then(({ iniciarFondo }) => {
      if (!activo || !lienzo.current) return
      fondo.current = iniciarFondo(lienzo.current, modoDeTema(temaActual()), () => setListo(true))
    })
    return () => { activo = false; fondo.current?.detener(); fondo.current = null }
  }, [lienzo])
  useEffect(() => { fondo.current?.cambiarModo(modo) }, [modo])
  return listo
}
