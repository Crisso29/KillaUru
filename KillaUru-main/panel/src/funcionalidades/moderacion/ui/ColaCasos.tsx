// Cola de casos de Moderación (diseño 2026-12, `.cola` + `.caso`): placa km, tipo, una línea y la severidad
import { PlacaKm, Severidad } from '@/compartido/ui'
import { formatearKm } from '@/compartido/formato/km'

/** Lo mínimo que la cola necesita de cada caso, venga de «Por revisar» o de «Esperan confirmación». */
export interface Caso { id: string; tipo: string; kmVia: number; severidadMostrada: number; linea: string }

interface Props {
  titulo: string
  regla: string
  casos: readonly Caso[]
  elegido: string | null
  vacio: string
  onElegir: (id: string) => void
  /** Nota fija al pie de la cola (p. ej. por qué un descartado absorbe sus reportes). */
  nota?: React.ReactNode
}

/**
 * Cada caso es un botón con `aria-pressed`: el elegido se abre en el detalle. El nombre accesible lleva tipo, km y la
 * línea, porque la placa es solo dibujo (`aria-hidden`).
 */
export function ColaCasos({ titulo, regla, casos, elegido, vacio, onElegir, nota }: Props) {
  return (
    <section className="card cola" aria-label={titulo}>
      <div className="cola-cab"><h2>{titulo}</h2><small>{regla}</small></div>
      {casos.length === 0 ? <p className="hint cola-vacia">{vacio}</p> : (
        <ul className="cola-lista">
          {casos.map((caso) => <li key={caso.id}><BotonCaso caso={caso} elegido={caso.id === elegido} onElegir={onElegir} /></li>)}
        </ul>
      )}
      {nota}
    </section>
  )
}

function BotonCaso({ caso, elegido, onElegir }: { caso: Caso; elegido: boolean; onElegir: (id: string) => void }) {
  return (
    <button type="button" className="caso" aria-pressed={elegido}
      aria-label={`${caso.tipo} · km ${formatearKm(caso.kmVia)} · ${caso.linea}`} onClick={() => onElegir(caso.id)}>
      <PlacaKm km={caso.kmVia} />
      <span className="caso-txt"><b>{caso.tipo}</b><span>{caso.linea}</span></span>
      <Severidad nivel={caso.severidadMostrada} tamano="sm" />
    </button>
  )
}
