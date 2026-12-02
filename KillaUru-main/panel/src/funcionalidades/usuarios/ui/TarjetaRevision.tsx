// Tarjeta «Revisión de privilegios» a la derecha de la tabla (diseño 2026-12; FR-034, RNF-10). Reemplaza el aviso
// de arriba: quién tiene acceso, cuándo vence la revisión y el botón que abre el diálogo.
import { Icono } from '@/compartido/ui'
import { formatearFechaLima } from '@/compartido/formato/fechas'
import { iniciales } from '@/compartido/formato/iniciales'
import type { EstadoRevision } from '@/api/dtos/001-identidad'
import { diasRestantes } from '../modelo/revision'
import { TEXTOS_USUARIOS as textos } from '../textos'

interface Props {
  revision: EstadoRevision
  /** Se recibe para poder probar la cuenta de días con una fecha fija. */
  ahora: Date
  onAbrir: () => void
}

export function TarjetaRevision({ revision, ahora, onAbrir }: Props) {
  const dias = diasRestantes(revision.venceUtc, ahora)
  return (
    <aside className="card tarjeta-revision" aria-labelledby="titulo-revision">
      <h2 id="titulo-revision">{textos.dialogoRevisionTitulo}</h2>
      <p className={dias < 0 ? 'revision-vencida' : 'hint'}>
        {dias < 0 ? textos.revisionVencida
          : `Vence el ${formatearFechaLima(revision.venceUtc)}, en ${dias} ${dias === 1 ? 'día' : textos.revisionDias}. ${textos.revisionConfirmar}`}
      </p>
      <ul className="revision-admins">
        {revision.administradores.map((admin) => (
          <li key={admin.id}><span className="av" aria-hidden="true">{iniciales(admin.correo)}</span><b>{admin.correo}</b></li>
        ))}
      </ul>
      <button type="button" className="ob pri" onClick={onAbrir}>Hacer revisión</button>
      <NotaPrivacidad />
    </aside>
  )
}

/** RNF-10: el panel nunca une una cuenta con sus viajes o detecciones. */
function NotaPrivacidad() {
  return (
    <div className="nota-privacidad">
      <Icono nombre="shield" />
      <p><b>{textos.privacidadTitulo}</b><span>{textos.privacidadTexto}</span></p>
    </div>
  )
}
