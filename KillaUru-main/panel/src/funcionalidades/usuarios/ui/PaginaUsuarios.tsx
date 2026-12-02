// T056 — PaginaUsuarios: tabla de usuarios con filtros, paginación y revisión (FR-031-FR-034). Diseño 2026-12:
// titular arriba, tabla a la izquierda y la tarjeta «Revisión de privilegios» a la derecha.
import { useState } from 'react'
import { useUsuarios } from '../api/useUsuarios'
import { useRevision } from '../api/useRevision'
import { FiltrosUsuarios } from './FiltrosUsuarios'
import { TablaUsuarios } from './TablaUsuarios'
import { TarjetaRevision } from './TarjetaRevision'
import { DialogoInvitar } from './DialogoInvitar'
import { DialogoRevision } from './DialogoRevision'
import { PaginadorUsuarios } from './PaginadorUsuarios'
import { useFiltrosUsuarios } from './useFiltrosUsuarios'
import { TEXTOS_USUARIOS as textos } from '../textos'
import { CabeceraPagina, Icono } from '@/compartido/ui'
import { titularUsuarios } from '../modelo/titular'
import { diasRestantes } from '../modelo/revision'

const TAMANO_PAGINA = 50

interface Props { correoActual: string }

export function PaginaUsuarios({ correoActual }: Props) {
  const filtros = useFiltrosUsuarios()
  const [dialogo, setDialogo] = useState<'invitar' | 'revision' | null>(null)
  const { data, isError, refetch } = useUsuarios(filtros.consulta)
  const { data: revision } = useRevision()
  if (isError) return <ErrorConReintento onReintentar={() => void refetch()} />
  const ahora = new Date(), titular = data && armarTitular(data.total, revision, hayFiltros(filtros), ahora)
  return (
    <section className="usuarios" aria-label={textos.titulo}>
      <CabeceraPagina nombre={textos.titulo} descripcion={textos.descripcion} titular={titular}
        acciones={<BotonInvitar onInvitar={() => setDialogo('invitar')} />} />
      <div className="usuarios-cuerpo">
        <TarjetaUsuarios filtros={filtros} datos={data} correoActual={correoActual} />
        {revision && <TarjetaRevision revision={revision} ahora={ahora} onAbrir={() => setDialogo('revision')} />}
      </div>
      {dialogo === 'invitar' ? <DialogoInvitar onCerrar={() => setDialogo(null)} />
        : dialogo === 'revision' && revision && <DialogoRevision revision={revision} onCerrar={() => setDialogo(null)} />}
    </section>
  )
}

const armarTitular = (total: number, revision: ReturnType<typeof useRevision>['data'], filtrado: boolean, ahora: Date) =>
  titularUsuarios({ total, filtrado, administradores: revision?.administradores.length ?? null,
    diasRevision: revision ? diasRestantes(revision.venceUtc, ahora) : null })

/** Con búsqueda, rol o estado elegidos, el total ya no son todas las cuentas. */
const hayFiltros = (filtros: ReturnType<typeof useFiltrosUsuarios>) => Boolean(filtros.busqueda.buscado || filtros.rol || filtros.estado)

function ErrorConReintento({ onReintentar }: { onReintentar: () => void }) {
  return (
    <div role="alert" className="note bad" style={{ display: 'flex', alignItems: 'center', gap: 'var(--s-13)' }}>
      <p style={{ flex: 1 }}>{textos.errorRed}</p>
      <button type="button" className="ob" onClick={onReintentar}>{textos.reintentar}</button>
    </div>
  )
}

interface PropsTarjeta {
  filtros: ReturnType<typeof useFiltrosUsuarios>
  datos: ReturnType<typeof useUsuarios>['data']
  correoActual: string
}

/** Filtros arriba, la tabla (o «sin resultados») y el pie con las páginas. */
function TarjetaUsuarios({ filtros, datos, correoActual }: PropsTarjeta) {
  const usuarios = datos?.elementos ?? []
  return (
    <div className="card">
      <FiltrosUsuarios texto={filtros.busqueda.texto} rol={filtros.rol} estado={filtros.estado} onChange={filtros.cambiarCampo} onBuscar={filtros.busqueda.buscarYa} />
      {usuarios.length === 0
        ? <p role="status" className="card-b hint">{textos.sinResultados}</p>
        : <TablaUsuarios usuarios={usuarios} correoActual={correoActual} />}
      <PaginadorUsuarios visibles={usuarios.length} total={datos?.total ?? 0} tamano={datos?.tamano ?? TAMANO_PAGINA}
        pagina={filtros.pagina} onCambiar={filtros.setPagina} />
    </div>
  )
}

function BotonInvitar({ onInvitar }: { onInvitar: () => void }) {
  return <button type="button" className="ob pri" onClick={onInvitar}><Icono nombre="plus" tamano={14} />{textos.invitar}</button>
}
