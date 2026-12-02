// T048 — PaginaMapa: filtros y selección en la dirección (FR-022, FR-026); diseño 2026-12 con tarjetas flotantes
import { EstadoError } from '@/compartido/ui'
import type { ErrorApi } from '@/api/problema'
import { useMapaAdmin } from '../api/useMapaAdmin'
import { LienzoMapa } from './LienzoMapa'
import { PanelLateral } from './PanelLateral'
import { TarjetaFiltros } from './TarjetaFiltros'
import { contarPorEstado } from '../modelo/interruptores'
import { Leyenda } from './Leyenda'
import { useEstadoEnDireccion } from './useEstadoEnDireccion'

export function PaginaMapa() {
  const { filtros, consulta, anomaliaId, seleccionar, cerrarDetalle, cambiarFiltros } = useEstadoEnDireccion()
  const { data, isLoading, error, refetch } = useMapaAdmin(consulta)
  const features = data?.features ?? []
  if (!isLoading && error) return <EstadoError error={error as ErrorApi} onReintentar={() => void refetch()} />
  // Diseño 2026-12: el mapa ocupa todo; encima flotan los filtros (arriba a la izquierda), la leyenda
  // (abajo a la izquierda) y el panel Detalle / Lista (a la derecha).
  return (
    <div className="mapl">
      <LienzoMapa datos={data} anomaliaId={anomaliaId} onSeleccionar={seleccionar} />
      <TarjetaFiltros filtros={filtros} cuenta={contarPorEstado(features)} onChange={cambiarFiltros} />
      <Leyenda />
      <aside className="flotante rp" aria-label="Detalle y lista de anomalías">
        <PanelLateral features={features} total={features.length} anomaliaId={anomaliaId}
          onSeleccionar={seleccionar} onCerrarDetalle={cerrarDetalle} />
      </aside>
    </div>
  )
}
