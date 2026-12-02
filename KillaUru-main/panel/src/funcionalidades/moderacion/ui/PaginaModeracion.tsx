// T067 — PaginaModeracion: Por revisar / Esperan confirmación (FR-028, FR-029). Diseño 2026-12: titular arriba,
// cola de casos a la izquierda y el caso elegido a la derecha, con su decisión al pie.
import { useSearchParams } from 'react-router'
import { CabeceraPagina, EstadoError, Esqueleto } from '@/compartido/ui'
import { relojReal } from '@/compartido/reloj'
import type { ErrorApi } from '@/api/problema'
import type { ElementoPendiente, ElementoPorRevisar } from '@/api/dtos/003-anomalias'
import { usePorRevisar, usePendientes } from '../api/useListasModeracion'
import { titularModeracion } from '../modelo/titular'
import { lineaPendiente, lineaPorRevisar } from '../modelo/caso'
import { ColaCasos } from './ColaCasos'
import { DetallePorRevisar } from './DetallePorRevisar'
import { DetallePendiente } from './DetallePendiente'
import { TEXTOS_MODERACION as textos } from '../textos'

type Pestana = 'por-revisar' | 'pendientes'

/**
 * La pestaña y el caso elegido viven en la dirección (`?pestana=pendientes&caso=<id>`): el Resumen enlaza directo a
 * la pestaña que corresponde. Sin `caso`, se abre el primero de la cola.
 */
export function PaginaModeracion() {
  const { pestana, porRevisar, pendientes, elegido, ir } = useModeracionEnDireccion()
  const consulta = pestana === 'por-revisar' ? porRevisar : pendientes
  const titular = porRevisar.data && pendientes.data ? titularModeracion(porRevisar.data, pendientes.data) : undefined
  return (
    <section className="moderacion" aria-label="Moderación">
      <CabeceraPagina nombre="Moderación" descripcion={textos.descripcion} titular={titular}
        acciones={<PestanasModeracion activa={pestana} onElegir={(nueva) => ir(nueva)}
          cantidades={[porRevisar.data?.length ?? 0, pendientes.data?.length ?? 0]} />} />
      {consulta.isLoading ? <Esqueleto alto={300} /> : consulta.error && <EstadoError error={consulta.error as ErrorApi} />}
      {consulta.data && <div className="decidir">
        {pestana === 'por-revisar'
          ? <ColaPorRevisar lista={porRevisar.data ?? []} elegido={elegido} onElegir={(id) => ir(pestana, id)} />
          : <ColaPendientes lista={pendientes.data ?? []} elegido={elegido} onElegir={(id) => ir(pestana, id)} />}
        {elegido && pestana === 'por-revisar' && <DetallePorRevisar key={elegido} id={elegido} />}
        {elegido && pestana === 'pendientes' && <DetallePendiente caso={pendientes.data!.find((caso) => caso.id === elegido)!} />}
      </div>}
    </section>
  )
}

/** Lee pestaña y caso de la dirección; sin `caso` (o si ya no está en la lista) se elige el primero de la cola. */
function useModeracionEnDireccion() {
  const [params, setParams] = useSearchParams()
  const pestana: Pestana = params.get('pestana') === 'pendientes' ? 'pendientes' : 'por-revisar'
  const porRevisar = usePorRevisar()
  const pendientes = usePendientes()
  const lista = (pestana === 'por-revisar' ? porRevisar.data : pendientes.data) ?? []
  const elegido = lista.find((caso) => caso.id === params.get('caso'))?.id ?? lista[0]?.id ?? null
  const ir = (nueva: Pestana, caso?: string) =>
    setParams({ ...(nueva === 'pendientes' && { pestana: nueva }), ...(caso && { caso }) }, { replace: true })
  return { pestana, porRevisar, pendientes, elegido, ir }
}

interface PropsCola<T> { lista: T[]; elegido: string | null; onElegir: (id: string) => void }

function ColaPorRevisar({ lista, elegido, onElegir }: PropsCola<ElementoPorRevisar>) {
  return <ColaCasos titulo={textos.pestanaPorRevisar} regla={textos.reglaPorRevisar} vacio={textos.vacioPorRevisar}
    casos={lista.map((caso) => ({ ...caso, linea: lineaPorRevisar(caso, relojReal.ahora()) }))}
    elegido={elegido} onElegir={onElegir} nota={<NotaAbsorbe />} />
}

function ColaPendientes({ lista, elegido, onElegir }: PropsCola<ElementoPendiente>) {
  return <ColaCasos titulo={textos.pestanaPendientes} regla={textos.reglaPendientes} vacio={textos.vacioPendientes}
    casos={lista.map((caso) => ({ ...caso, linea: lineaPendiente(caso) }))} elegido={elegido} onElegir={onElegir} />
}

/** Por qué un descartado sigue apareciendo aquí (RN-06), al pie de la cola. */
function NotaAbsorbe() {
  return <p className="cola-nota"><b>{textos.absorbeTitulo}</b><span>{textos.absorbeTexto}</span></p>
}

interface PropsPestanas { activa: Pestana; onElegir: (pestana: Pestana) => void; cantidades: [number, number] }

function PestanasModeracion({ activa, onElegir, cantidades: [porRevisar, pendientes] }: PropsPestanas) {
  return (
    <div role="tablist" className="seg" aria-label="Listas de moderación">
      <button type="button" role="tab" aria-selected={activa === 'por-revisar'} onClick={() => onElegir('por-revisar')}>
        {textos.pestanaPorRevisar} <span className="c">{porRevisar}</span>
      </button>
      <button type="button" role="tab" aria-selected={activa === 'pendientes'} onClick={() => onElegir('pendientes')}>
        {textos.pestanaPendientes} <span className="c">{pendientes}</span>
      </button>
    </div>
  )
}
