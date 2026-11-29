import { useLocation } from 'react-router'
import { BotonTema } from '@/compartido/ui'
import { BusquedaRapida } from './BusquedaRapida'
import { migas } from './secciones'

interface Props {
  entorno: string
}

/** Barra superior del prototipo (`.ops-top`): migas, búsqueda rápida (Ctrl K) y la marca DEMO fuera de producción y el
 * interruptor de modo oscuro (FR-054). */
export function BarraSuperior({ entorno }: Props) {
  const { pathname } = useLocation()
  const ubicacion = migas(pathname)
  return (
    <header className="ops-top">
      {ubicacion && <div className="crumb" aria-label="Estás en">{ubicacion.grupo} / <b>{ubicacion.seccion}</b></div>}
      <BusquedaRapida />
      <div className="ops-top-acciones">
        {entorno !== 'produccion' && <span className="env" title="Entorno de demostración con datos de ejemplo">DEMO</span>}
        <BotonTema />
      </div>
    </header>
  )
}
