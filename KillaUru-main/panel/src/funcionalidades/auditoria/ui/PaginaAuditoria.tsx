// T080 — Auditoría (US6): filtros, tabla y páginas. Solo compone: el actor lo resuelve `useActorFiltrado`, los
// correos de la página `useActores` (una sola petición `?ids=`, compartida con Exportación y el Historial del mapa).
// Diseño 2026-12: titular, tarjeta de integridad, categorías con botones y la tabla.
import { useState } from 'react'
import { TEXTOS_AUDITORIA } from '../textos'
import { CabeceraPagina, Esqueleto, Icono } from '@/compartido/ui'
import { titularAuditoria } from '../modelo/titular'
import { useActores } from '@/funcionalidades/usuarios'
import { FiltrosAuditoria, type ValoresFiltros } from './FiltrosAuditoria'
import { TablaAuditoria } from './TablaAuditoria'
import { PaginacionAuditoria } from './PaginacionAuditoria'
import { useAuditoria } from '../api/useAuditoria'
import { useActorFiltrado } from '../api/useActorFiltrado'

const FILTROS_INICIALES: ValoresFiltros = { desde: '', hasta: '', categoria: '', accion: '', actor: '' }
const TAMANO_PAGINA = 50

export function PaginaAuditoria() {
  const { filtros, cambiarFiltros, pagina, setPagina, actor, consulta: { data, isLoading, isError } } = useConsultaAuditoria()
  const correos = useActores(data?.elementos.map((registro) => registro.actorId) ?? [])
  const titular = data && titularAuditoria({ registros: data.elementos, total: data.total, filtrado: Object.values(filtros).some(Boolean), ahora: new Date() })
  return (
    <section className="auditoria" aria-label={TEXTOS_AUDITORIA.titulo}>
      <CabeceraPagina nombre={TEXTOS_AUDITORIA.titulo} descripcion={TEXTOS_AUDITORIA.descripcion} titular={titular}
        acciones={<SoloLectura />} />
      <Integridad total={data?.total} />
      <FiltrosAuditoria valores={filtros} onChange={cambiarFiltros} />
      <Estados sinCuenta={actor.sinCuenta} cargando={isLoading} fallo={isError} />
      {data && <div className="card">
        <TablaAuditoria registros={data.elementos} correosActores={correos} />
        <PaginacionAuditoria pagina={pagina} total={data.total} tamano={data.tamano || TAMANO_PAGINA} onCambiar={setPagina} />
      </div>}
    </section>
  )
}

/** Filtros y página en estado local; cambiar un filtro vuelve a la página 1. */
function useConsultaAuditoria() {
  const [filtros, setFiltros] = useState<ValoresFiltros>(FILTROS_INICIALES)
  const [pagina, setPagina] = useState(1)
  const actor = useActorFiltrado(filtros.actor)
  const consulta = useAuditoria({ ...soloConValor(filtros), actorId: actor.actorId, pagina })
  const cambiarFiltros = (valores: ValoresFiltros) => { setFiltros(valores); setPagina(1) }
  return { filtros, cambiarFiltros, pagina, setPagina, actor, consulta }
}

function SoloLectura() {
  return <span className="insignia-lectura"><Icono nombre="lock" tamano={14} />{TEXTOS_AUDITORIA.insignia}</span>
}

/** Tarjeta `.integridad`: por qué se puede confiar en el registro, cuántos hay y en qué hora se leen. */
function Integridad({ total }: { total?: number }) {
  return (
    <div className="card integridad">
      <span className="integridad-ico"><Icono nombre="lock" /></span>
      <p><b>{TEXTOS_AUDITORIA.integridadTitulo}</b><span>{TEXTOS_AUDITORIA.integridadTexto}</span></p>
      <p className="integridad-total">{total !== undefined && <b>{total.toLocaleString('es-PE')} registros</b>}<span>{TEXTOS_AUDITORIA.filtros.hora}</span></p>
    </div>
  )
}

/** Los filtros vacíos no se envían: «sin filtro», no «filtro igual a vacío». */
function soloConValor({ desde, hasta, categoria, accion }: ValoresFiltros) {
  return { desde: desde || undefined, hasta: hasta || undefined, categoria: categoria || undefined, accion: accion || undefined }
}

function Estados({ sinCuenta, cargando, fallo }: { sinCuenta: boolean; cargando: boolean; fallo: boolean }) {
  return (
    <>
      {sinCuenta && <p role="alert" className="note warn">{TEXTOS_AUDITORIA.sinCuenta}</p>}
      {cargando && <Esqueleto filas={5} alto={40} />}
      {fallo && <p role="alert" className="note bad">{TEXTOS_AUDITORIA.error}</p>}
    </>
  )
}
