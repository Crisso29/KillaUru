// Cabecera del caso elegido en Moderación (diseño 2026-12, `.det-cab`): placa grande, tipo, severidad, estado e id
import { InsigniaEstado, NOMBRE_SEVERIDAD, PlacaKm } from '@/compartido/ui'

interface Props { id: string; tipo: string; kmVia: number; severidadMostrada: number; estado: string }

/** La misma para «Por revisar» y «Esperan confirmación»: así los dos detalles se leen igual. */
export function CabeceraCaso({ id, tipo, kmVia, severidadMostrada, estado }: Props) {
  return (
    <header className="det-cab">
      <PlacaKm km={kmVia} grande />
      <div>
        <h2>{tipo}</h2>
        <p className="det-meta">
          <span>{NOMBRE_SEVERIDAD[severidadMostrada]}</span><InsigniaEstado estado={estado} />
          <span className="mono">{id.slice(0, 8)}</span>
        </p>
      </div>
    </header>
  )
}
