// T076 (diseño 2026-12) — UltimosCambios: lista con placa de km, «Qué pasó», tipo · quién, hora y estado (FR-020)
import { Link } from 'react-router'
import type { TransicionReciente } from '@/api/dtos/003-anomalias'
import { textoQuePaso } from '@/compartido/textos/transicion'
import { TEXTOS_RESUMEN } from '../textos'
import { formatearHoraLima } from '@/compartido/formato/fechas'
import { formatearKm } from '@/compartido/formato/km'
import { InsigniaEstado, PlacaKm } from '@/compartido/ui'
import { useActores } from '@/funcionalidades/usuarios'

interface Props {
  transiciones: TransicionReciente[]
}

const { titulo, subtitulo, pie, sistema } = TEXTOS_RESUMEN.ultimosCambios

export function UltimosCambios({ transiciones }: Props) {
  return (
    <section className="card ultimos-cambios" aria-label={titulo}>
      <div className="card-h"><h3>{titulo}</h3><Link to="/auditoria" className="enlace-dw">Ver auditoría</Link></div>
      <p className="card-sub">{subtitulo}</p>
      {transiciones.length === 0
        ? <p className="card-b hint">{TEXTOS_RESUMEN.vacio.ultimosCambios}</p>
        : <ListaCambios transiciones={transiciones} />}
      <p className="pie-dw">{pie}</p>
    </section>
  )
}

/** «Quién» se ve como en el Historial y la Auditoría: el correo del administrador, o «sistema». */
function ListaCambios({ transiciones }: Props) {
  const correos = useActores(transiciones.map((transicion) => transicion.actorId))
  const quien = (actorId: string | null) => (actorId ? correos[actorId] ?? actorId : sistema)
  return (
    <ul className="lista-placas">
      {transiciones.map((transicion) => (
        <FilaCambio key={`${transicion.anomaliaId}-${transicion.ocurridaUtc}`} transicion={transicion} quien={quien(transicion.actorId)} />
      ))}
    </ul>
  )
}

/** Una fila: placa km, qué pasó, enlace al mapa y quién; a la derecha la hora y el estado nuevo. */
function FilaCambio({ transicion, quien }: { transicion: Props['transiciones'][number]; quien: string }) {
  return (
    <li className="fila-placa">
      <PlacaKm km={transicion.kmVia} />
      <span className="fila-placa__texto">
        <b>{textoQuePaso(transicion.desde, transicion.hacia, transicion.actorId)}</b>
        <small><Link to={`/mapa?anomalia=${transicion.anomaliaId}`}>{transicion.tipo} · km {formatearKm(transicion.kmVia)}</Link> · <span>{quien}</span></small>
      </span>
      <span className="fila-placa__der">
        <time className="mono" dateTime={transicion.ocurridaUtc}>{formatearHoraLima(transicion.ocurridaUtc)}</time>
        <span aria-label="Estado nuevo"><InsigniaEstado estado={transicion.hacia} /></span>
      </span>
    </li>
  )
}
