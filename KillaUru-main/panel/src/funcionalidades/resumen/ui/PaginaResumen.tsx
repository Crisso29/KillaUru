// T076 (diseño 2026-12) — PaginaResumen: cabecera con titular y periodo, indicadores, y debajo dos columnas: a la
// izquierda la franja del corredor, «Requiere atención» y el gráfico; a la derecha los últimos cambios (FR-015…FR-020).
import { useState } from 'react'
import type { AnomaliaFeature } from '@/api/dtos/002-mapa'
import { useIndicadores } from '../api/useIndicadores'
import { useTransiciones } from '../api/useTransiciones'
import { FranjaIndicadores } from './FranjaIndicadores'
import { GraficoEventos } from './GraficoEventos'
import { UltimosCambios } from './UltimosCambios'
import { SelectorDias, type Dias } from './SelectorDias'
import { TEXTOS_RESUMEN } from '../textos'
import { titularResumen } from '../modelo/titular'
import { CabeceraPagina, Esqueleto, Icono } from '@/compartido/ui'
import { formatearDiaLargoLima } from '@/compartido/formato/fechas'

interface Props {
  requiereAtencionSlot?: React.ReactNode
  franjaSlot?: React.ReactNode
  /** Anomalías activas del corredor: dan el titular. Sin ellas (cargando), no hay titular. */
  activas?: AnomaliaFeature[]
  /** Fecha de la ceja; por defecto hoy (se inyecta en pruebas). */
  hoy?: Date
}

/** Cuántos cambios caben en la columna derecha sin desplazarse. */
const CAMBIOS_VISIBLES = 8

export function PaginaResumen({ requiereAtencionSlot, franjaSlot, activas, hoy = new Date() }: Props) {
  const [dias, setDias] = useState<Dias>(14)
  const { data: resumen, isLoading, isError } = useIndicadores(dias)
  const cabecera = (
    <CabeceraPagina nombre="Resumen" descripcion={TEXTOS_RESUMEN.descripcion(formatearDiaLargoLima(hoy.toISOString()))}
      titular={activas && titularResumen(activas)}
      acciones={<><SelectorDias dias={dias} onCambio={setDias} /><PanelesTecnicos url={resumen?.urlPanelesTecnicos} /></>} />
  )
  const listo = !isLoading && !isError && resumen?.indicadores
  // La cabecera es siempre el mismo nodo: así el selector de periodo no se vuelve a montar cuando llegan los datos
  return (
    <section aria-label="Resumen" className="resumen" aria-busy={isLoading}>
      {cabecera}
      {listo ? <CuerpoResumen resumen={resumen} franjaSlot={franjaSlot} requiereAtencionSlot={requiereAtencionSlot} />
        : <ResumenSinDatos cargando={isLoading} />}
    </section>
  )
}

interface PropsCuerpo { resumen: NonNullable<ReturnType<typeof useIndicadores>['data']>; franjaSlot: React.ReactNode; requiereAtencionSlot: React.ReactNode }

/** Indicadores arriba; a la izquierda la franja, «Requiere atención» y el gráfico; a la derecha los últimos cambios. */
function CuerpoResumen({ resumen, franjaSlot, requiereAtencionSlot }: PropsCuerpo) {
  return (
    <>
      <FranjaIndicadores indicadores={resumen.indicadores} />
      <div className="resumen-cuerpo">
        <div className="resumen-principal">
          {franjaSlot}
          <div className="resumen-fila">{requiereAtencionSlot}<GraficoEventos datos={resumen.eventosPorDia} /></div>
        </div>
        <SeccionUltimosCambios />
      </div>
    </>
  )
}

/** Mientras cargan los indicadores o si fallan, la cabecera se queda (el administrador sabe dónde está). */
function ResumenSinDatos({ cargando }: { cargando: boolean }) {
  if (!cargando) return <p role="alert" className="note bad">{TEXTOS_RESUMEN.error.indicadores}</p>
  return <><p className="sr-only">{TEXTOS_RESUMEN.cargando.indicadores}</p><Esqueleto filas={3} alto={89} /></>
}

/** Si fallan los últimos cambios, el resto del Resumen sigue visible. */
function SeccionUltimosCambios() {
  const { data: transiciones = [], isError } = useTransiciones(CAMBIOS_VISIBLES)
  if (isError) return <p role="alert" className="note bad">{TEXTOS_RESUMEN.error.ultimosCambios}</p>
  return <UltimosCambios transiciones={transiciones} />
}

/** Grafana Cloud en otra pestaña; solo aparece cuando la API da su dirección. */
function PanelesTecnicos({ url }: { url?: string }) {
  if (!url) return null
  return (
    <a className="ob" href={url} target="_blank" rel="noopener noreferrer" aria-label={`${TEXTOS_RESUMEN.panelesTecnicos} (abre en otra pestaña)`}>
      {TEXTOS_RESUMEN.panelesTecnicos}<Icono nombre="ext" tamano={14} />
    </a>
  )
}
