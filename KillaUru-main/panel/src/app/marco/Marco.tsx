import type { EstadoSesion } from '@/sesion/estadoSesion'
import { Marca } from '@/compartido/ui'
import { MenuLateral } from './MenuLateral'
import { PieSesion } from './PieSesion'
import { BusquedaRapida } from './BusquedaRapida'

interface Props {
  sesion: Extract<EstadoSesion, { tipo: 'activa' }>
  porRevisar: number
  onSalir: () => void
  entorno: string
  /** URL pública de la página de estado (UptimeRobot, HU-17). */
  urlEstado?: string
  /** El mapa ocupa todo el lienzo, sin el margen de página. */
  completo?: boolean
  children: React.ReactNode
}

/**
 * T019 (diseño 2026-12): armazón del panel. A la izquierda, el menú lateral oscuro en los dos temas: marca, DEMO fuera
 * de producción, búsqueda rápida (Ctrl K), menú y pie con estado del servicio, tema y sesión. A la derecha, el lienzo
 * redondeado con la página. No hay barra superior. «Saltar al contenido» es el primer elemento enfocable (WCAG 2.4.1).
 */
export function Marco({ sesion, porRevisar, onSalir, entorno, urlEstado = '#', completo = false, children }: Props) {
  return (
    <div className="ops">
      <a href="#contenido" className="saltar">Saltar al contenido</a>
      <aside className="ops-side">
        <div className="ops-logo">
          <Marca tamano="sm" conOps />
          {entorno !== 'produccion' && <span className="env" title="Entorno de demostración con datos de ejemplo">DEMO</span>}
        </div>
        <BusquedaRapida />
        <MenuLateral porRevisar={porRevisar} />
        <PieSesion correo={sesion.correo ?? ''} sesionVenceUtc={sesion.sesionVenceUtc} urlEstado={urlEstado} onSalir={onSalir} />
      </aside>
      <main id="contenido" className={completo ? 'ops-main ops-main--completo' : 'ops-main'} tabIndex={-1}>
        {completo ? children : <div className="ops-pg">{children}</div>}
      </main>
    </div>
  )
}
