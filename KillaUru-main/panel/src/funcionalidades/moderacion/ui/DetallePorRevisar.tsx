// Detalle de un descartado que sigue recibiendo reportes (diseño 2026-12, `.detalle`): datos, reportes por día,
// historial y la barra de decisión «Mantener descartada» / «Reabrir» (RN-06, FR-028)
import { useState } from 'react'
import { Boton, EstadoError, Esqueleto } from '@/compartido/ui'
import type { ErrorApi } from '@/api/problema'
import { useDetalleAnomalia } from '@/funcionalidades/mapa/api/useDetalleAnomalia'
import { DatosAnomalia } from '@/funcionalidades/mapa/ui/DatosAnomalia'
import { ReportesPorDia } from '@/funcionalidades/mapa/ui/ReportesPorDia'
import { Historial } from '@/funcionalidades/mapa/ui/Historial'
import { useModerar } from '../api/useModerar'
import { DialogoModeracion } from './DialogoModeracion'
import { CabeceraCaso } from './CabeceraCaso'
import { TEXTOS_MODERACION as textos } from '../textos'

export function DetallePorRevisar({ id }: { id: string }) {
  const { data: detalle, isLoading, error } = useDetalleAnomalia(id)
  if (isLoading) return <section className="card detalle"><Esqueleto alto={300} /></section>
  if (error) return <section className="card detalle"><EstadoError error={error as ErrorApi} /></section>
  if (!detalle) return null
  return (
    <section className="card detalle" aria-label={`Detalle de ${detalle.tipo}`}>
      <CabeceraCaso {...detalle} />
      <div className="det-cuerpo">
        <ReportesPorDia datos={detalle.reportesPorDia} />
        <DatosAnomalia detalle={detalle} />
        <Historial historial={detalle.historial} />
      </div>
      <BarraDecision id={detalle.id} />
    </section>
  )
}

/** RN-06: «Mantener descartada» se aplica al instante (reinicia el contador); «Reabrir» publica la anomalía y se confirma. */
function BarraDecision({ id }: { id: string }) {
  const [confirmando, setConfirmando] = useState(false)
  const moderar = useModerar()
  const reabrir = async () => {
    await moderar.mutateAsync({ id, accion: 'Reabrir' })
    setConfirmando(false)
  }
  return (
    <div className="decision">
      <p><b>{textos.accionReabrir}</b> {textos.decisionPorRevisar}<b>{textos.accionMantenerDescartada}</b> {textos.decisionMantener}</p>
      <Boton variante="secundario" disabled={moderar.isPending}
        onClick={() => void moderar.mutateAsync({ id, accion: 'MantenerDescartada' })}>{textos.accionMantenerDescartada}</Boton>
      <Boton variante="primario" onClick={() => setConfirmando(true)}>{textos.accionReabrir}</Boton>
      {confirmando && <DialogoModeracion accion="Reabrir" idCorto={id.slice(0, 8)} cargando={moderar.isPending}
        onConfirmar={reabrir} onCancelar={() => setConfirmando(false)} />}
    </div>
  )
}
