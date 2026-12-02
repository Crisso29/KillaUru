// Tarjeta flotante de filtros del mapa (FR-022, diseño 2026-12 `.capas`): ruta, periodo, tipo, severidad y estados
import { MenuFiltro } from '@/compartido/ui'
import { textoEstado } from '@/compartido/textos/estados'
import type { EstadoAnomalia } from '@/api/dtos/002-mapa'
import { TEXTOS_MAPA } from '../textos'
import { TRAMO_DEMO_KM } from '../modelo/tramoDemo'
import { ESTADOS_EN_ORDEN, alternarEstado } from '../modelo/interruptores'
import type { FiltrosMapa, Periodo } from '../modelo/filtros'

const TIPOS = ['Bache', 'Hundimiento'] as const
const SEVERIDADES = [1, 2, 3, 4, 5] as const
const PERIODOS: readonly { valor: Periodo; texto: string }[] = [
  { valor: '24h', texto: '24 h' }, { valor: '7d', texto: '7 días' }, { valor: '30d', texto: '30 días' },
]
const TEXTO_TRAMO = `${TEXTOS_MAPA.dentroDemo}: km ${TRAMO_DEMO_KM.desde} a ${String(TRAMO_DEMO_KM.hasta).replace('.', ',')}`

interface Props {
  filtros: FiltrosMapa
  /** Anomalías visibles de cada estado (ver [contarPorEstado]). */
  cuenta: Record<EstadoAnomalia, number>
  onChange: (filtros: FiltrosMapa) => void
}

/**
 * Reemplaza la barra de menús: el periodo pasa a botones y cada estado a un interruptor con su cantidad.
 * Los filtros siguen viajando en la URL (los mismos `FiltrosMapa`), así un enlace guardado sigue sirviendo.
 */
export function TarjetaFiltros({ filtros, cuenta, onChange }: Props) {
  return (
    <section className="flotante capas" aria-label="Filtros del mapa">
      <RutaDemo />
      <BotonesPeriodo filtros={filtros} onChange={onChange} />
      <MenusTipoSeveridad filtros={filtros} onChange={onChange} />
      <InterruptoresEstado filtros={filtros} cuenta={cuenta} onChange={onChange} />
    </section>
  )
}

type PropsParte = Omit<Props, 'cuenta'>

/** Escudo de la vía y el tramo donde hay datos de demostración. */
function RutaDemo() {
  return (
    <div className="capas-ruta">
      <span className="escudo" aria-hidden="true">PE 28A</span>
      <div><b>{TEXTOS_MAPA.ruta}</b><small>{TEXTO_TRAMO}</small></div>
    </div>
  )
}

function BotonesPeriodo({ filtros, onChange }: PropsParte) {
  return (
    <div className="seg capas-periodo" role="group" aria-label={TEXTOS_MAPA.periodoLabel}>
      {PERIODOS.map(({ valor, texto }) => (
        <button key={valor} type="button" aria-pressed={filtros.periodo === valor}
          onClick={() => onChange({ ...filtros, periodo: valor })}>{texto}</button>
      ))}
    </div>
  )
}

function MenusTipoSeveridad({ filtros, onChange }: PropsParte) {
  return (
    <div className="capas-menus">
      <MenuFiltro etiqueta={TEXTOS_MAPA.tipoLabel} opciones={TIPOS.map((tipo) => ({ valor: tipo, etiqueta: tipo }))}
        seleccionadas={[...filtros.tipos]} onChange={(vals) => onChange({ ...filtros, tipos: TIPOS.filter((tipo) => vals.includes(tipo)) })} />
      <MenuFiltro etiqueta={TEXTOS_MAPA.severidadLabel} opciones={SEVERIDADES.map((nivel) => ({ valor: String(nivel), etiqueta: String(nivel) }))}
        seleccionadas={filtros.severidades.map(String)} onChange={(vals) => onChange({ ...filtros, severidades: vals.map(Number) })} />
    </div>
  )
}

/** Una casilla real con `role="switch"` por estado; el nombre accesible lleva la cantidad cuando está encendido. */
function InterruptoresEstado({ filtros, cuenta, onChange }: Props) {
  return (
    <ul className="capas-estados">
      {ESTADOS_EN_ORDEN.map((estado) => {
        const encendido = filtros.estados.includes(estado)
        return (
          <li key={estado}><label className="capa">
            <span>{textoEstado(estado)}</span>
            {encendido && <span className="cnt num" aria-hidden="true">{cuenta[estado]}</span>}
            <input type="checkbox" role="switch" className="interruptor" checked={encendido}
              aria-label={encendido ? `${textoEstado(estado)}: ${cuenta[estado]}` : textoEstado(estado)}
              onChange={() => onChange(alternarEstado(filtros, estado))} />
          </label></li>
        )
      })}
    </ul>
  )
}
