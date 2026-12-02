import { Icono, SelectorTema } from '@/compartido/ui'
import { formatearHoraLima } from '@/compartido/formato/fechas'
import { fraccionRestante } from '@/sesion/planificador'
import { iniciales } from '@/compartido/formato/iniciales'

interface Props {
  correo: string
  sesionVenceUtc: Date
  urlEstado: string
  onSalir: () => void
}

/**
 * Pie del menú lateral (diseño 2026-12): enlace al estado del servicio (UptimeRobot, HU-17), selector de tema
 * (FR-054), quién está y hasta cuándo dura la sesión (8 h máx., barra con lo que queda) y «Salir».
 */
export function PieSesion({ correo, sesionVenceUtc, urlEstado, onSalir }: Props) {
  return (
    <div className="ops-me">
      <a className="estado-srv" href={urlEstado} target="_blank" rel="noopener noreferrer">
        <Icono nombre="chart" tamano={14} />
        <span><b>Estado del servicio</b><small>Página de UptimeRobot</small></span>
        <Icono nombre="ext" tamano={12} />
      </a>
      <SelectorTema />
      <div className="ops-usuario">
        <div className="me">
          <span className="av av-yo" aria-hidden="true">{iniciales(correo)}</span>
          <div><b title={correo}>{correo.split('@')[0] ?? correo}</b><TiempoSesion venceUtc={sesionVenceUtc} /></div>
        </div>
        <BarraSesion venceUtc={sesionVenceUtc} />
        <button type="button" className="btn-salir" onClick={onSalir}><Icono nombre="out" tamano={14} />Salir</button>
      </div>
    </div>
  )
}

function TiempoSesion({ venceUtc }: { venceUtc: Date }) {
  return <small>Sesión hasta {formatearHoraLima(venceUtc.toISOString())}</small>
}

/** Lo que queda de las 8 h de sesión (se lee como progressbar). */
function BarraSesion({ venceUtc }: { venceUtc: Date }) {
  const porcentaje = Math.round(fraccionRestante(venceUtc, new Date()) * 100)
  return (
    <span className="bar" role="progressbar" aria-label="Tiempo de sesión restante" aria-valuemin={0} aria-valuemax={100} aria-valuenow={porcentaje}>
      <i style={{ width: `${porcentaje}%` }} />
    </span>
  )
}
