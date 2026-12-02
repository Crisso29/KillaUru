// Diseño 2026-12 — el mapa encuadra y centra solo en la parte que no tapan las tarjetas flotantes (FR-021, FR-055).
import { useEffect, type RefObject } from 'react'
import type maplibregl from 'maplibre-gl'
import { margenesTapados, type Caja } from '../modelo/margenes'

/** Aire entre la vía y el borde de una tarjeta. */
const AIRE = 16

/** Cada tarjeta flotante, en píxeles desde la esquina del mapa. */
function cajasDe(mapa: HTMLElement): Caja[] {
  const origen = mapa.getBoundingClientRect()
  return [...mapa.querySelectorAll<HTMLElement>('.flotante')].map((tarjeta) => {
    const caja = tarjeta.getBoundingClientRect()
    return { left: caja.left - origen.left, top: caja.top - origen.top, right: caja.right - origen.left, bottom: caja.bottom - origen.top }
  })
}

/**
 * Le dice al mapa cuánto tapan los filtros, la leyenda y el panel (`setPadding`): encuadrar, volar a una anomalía y
 * centrar usan solo la parte libre. Se recalcula cuando cambia el tamaño del mapa o de una tarjeta (el panel crece al
 * abrir un detalle).
 */
export function useMargenesDeTarjetas(mapaRef: RefObject<maplibregl.Map | null>, contenedor: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const pagina = contenedor.current?.closest<HTMLElement>('.mapl')
    if (!pagina || typeof ResizeObserver !== 'function') return
    const ajustar = (): void => {
      const tapado = margenesTapados({ ancho: pagina.clientWidth, alto: pagina.clientHeight }, cajasDe(pagina))
      mapaRef.current?.setPadding({ top: tapado.top + AIRE, right: tapado.right + AIRE, bottom: tapado.bottom + AIRE, left: tapado.left + AIRE })
    }
    const vigia = new ResizeObserver(ajustar)
    vigia.observe(pagina)
    pagina.querySelectorAll('.flotante').forEach((tarjeta) => vigia.observe(tarjeta))
    return () => vigia.disconnect()
  }, [mapaRef, contenedor])
}
