// Detalle de una anomalía que espera confirmación (diseño 2026-12): solo lectura, con «Ver en el mapa» (FR-029, RN-08)
import { Link } from 'react-router'
import { formatearRelativo } from '@/compartido/formato/relativo'
import { formatearUtcCorto } from '@/compartido/formato/fechas'
import { relojReal } from '@/compartido/reloj'
import type { ElementoPendiente } from '@/api/dtos/003-anomalias'
import { TEXTOS_MODERACION as textos } from '../textos'
import { CabeceraCaso } from './CabeceraCaso'

/** Usa solo los datos de la lista: no hay nada que decidir, así que no se pide el detalle completo. */
export function DetallePendiente({ caso }: { caso: ElementoPendiente }) {
  return (
    <section className="card detalle" aria-label={`Detalle de ${caso.tipo}`}>
      <CabeceraCaso {...caso} estado="PendienteConfirmacion" />
      <div className="det-cuerpo">
        <div className="kv">
          <div><span>Reportes</span><b>{caso.reportes}</b></div>
          <div><span>Primer reporte</span><b>{formatearRelativo(caso.primerReporteUtc, relojReal.ahora())}</b></div>
          <div><span>Vence</span><b>{formatearUtcCorto(caso.venceUtc)}</b></div>
        </div>
      </div>
      <div className="decision">
        <p>{textos.decisionPendiente}</p>
        <Link to={`/mapa?estado=PendienteConfirmacion&anomalia=${caso.id}`} className="ob">{textos.verEnMapa}</Link>
      </div>
    </section>
  )
}
