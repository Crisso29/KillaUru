import { useEffect, useRef, useState, useSyncExternalStore, type RefObject } from 'react'
import { suscribirTema, temaActual } from '../../tema/preferencia'
import type { Tema } from '../../tema/modelo/tema'
import type { FondoEnMarcha } from './vivo/motor'
import { esperarTurno } from './turno'
import type { Modo } from './vivo/paletas'
import fotoDia from './vivo/fotos/dia.webp'
import fotoNoche from './vivo/fotos/noche.webp'

export const modoDeTema = (tema: Tema): Modo => (tema === 'oscuro' ? 'noche' : 'dia')

const FOTOS: Record<Modo, string> = { noche: fotoNoche, dia: fotoDia }

/**
 * Fondo de las pantallas de acceso: de inmediato se ve una foto quieta del mismo paisaje (ver `vivo/foto.ts`) y, encima,
 * la animación entra con un fundido cuando termina de pintarse; como foto y animación usan el mismo encuadre 16:9, solo
 * se nota que el auto y las luciérnagas aparecen. Así el formulario nunca espera. Sigue al tema: oscuro es noche y
 * claro es día. Es decorativo (`aria-hidden`).
 */
export function FondoVivo() {
  const lienzo = useRef<HTMLCanvasElement>(null)
  const modo = modoDeTema(useSyncExternalStore(suscribirTema, temaActual))
  const listo = usePaisajeAnimado(lienzo, modo)
  return (
    <div className="fondo-vivo" aria-hidden="true">
      <img className="fondo-vivo-foto" src={FOTOS[modo]} alt="" decoding="async" />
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
    // El paisaje es adorno: espera su turno (primero el desafío anti-bot, ver `turno.ts`) y su código llega en un
    // archivo aparte, después de que el formulario ya se ve
    void esperarTurno().then(() => import('./vivo/motor')).then(({ iniciarFondo }) => {
      if (!activo || !lienzo.current) return
      fondo.current = iniciarFondo(lienzo.current, modoDeTema(temaActual()), () => setListo(true))
    })
    return () => { activo = false; fondo.current?.detener(); fondo.current = null }
  }, [lienzo])
  useEffect(() => { fondo.current?.cambiarModo(modo) }, [modo])
  return listo
}
