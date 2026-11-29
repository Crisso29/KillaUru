// T061 — PaginaFijarContrasena: formulario nueva contraseña (restablecer | invitacion, FR-014)
// 2026-11-28: ojo para ver la contraseña y requisitos con check en vivo (obligatorios = servidor, D13).
import { type FormEvent, useRef, useState } from 'react'
import { tokenDelFragmento } from '../modelo/tokenDelFragmento'
import { validarConfirmacion, validarContrasena } from '../modelo/contrasena'
import { evaluarRequisitos } from '../modelo/requisitos'
import { useFijarContrasena } from '../api/useEnlaces'
import { CampoContrasena, PaginaAcceso } from '@/compartido/ui'
import { TEXTOS_CUENTA as textos } from '../textos'
import { ResultadoEnlace } from './ResultadoEnlace'
import { RequisitosContrasena } from './RequisitosContrasena'

interface Props {
  modo?: 'restablecer' | 'invitacion'
}

const ID_REQUISITOS = 'requisitos-contrasena'

export function PaginaFijarContrasena({ modo = 'restablecer' }: Props) {
  const fijar = useFijarContrasena()
  const token = useRef(tokenDelFragmento())
  const [errorLocal, setErrorLocal] = useState<string | null>(null)
  const enviar = (nueva: string, confirmacion: string) => {
    const error = validarConfirmacion(nueva, confirmacion) ?? validarContrasena(nueva)
    setErrorLocal(error)
    if (!error) fijar.mutate({ token: token.current ?? '', nuevaContrasena: nueva })
  }
  if (fijar.isSuccess) {
    return <ResultadoEnlace titulo={textos.fijarContrasena} mensaje={modo === 'restablecer' ? textos.okRestablecer : textos.okInvitacion} exito />
  }
  return <FormularioContrasena onEnviar={enviar} error={errorLocal ?? (fijar.isError ? textos.enlaceInvalido : null)} ocupado={fijar.isPending} />
}

interface PropsFormulario { onEnviar: (nueva: string, confirmacion: string) => void; error: string | null; ocupado: boolean }

/**
 * El botón queda activo aunque falte un requisito: al pulsarlo se explica qué falta (un botón desactivado no dice
 * por qué). La lista de requisitos ya avisa en vivo.
 */
function FormularioContrasena({ onEnviar, error, ocupado }: PropsFormulario) {
  const [nueva, setNueva] = useState('')
  const [confirmacion, setConfirmacion] = useState('')
  const enviar = (evento: FormEvent<HTMLFormElement>) => { evento.preventDefault(); onEnviar(nueva, confirmacion) }
  return (
    <PaginaAcceso titulo={textos.fijarContrasena} descripcion={textos.descripcionFijar}>
      <form onSubmit={enviar} className="formulario-login">
        <CampoContrasena nombre="nueva" etiqueta={textos.fijarContrasena} autocompletar="new-password"
          valor={nueva} onCambiar={setNueva} descripcion={ID_REQUISITOS} />
        <CampoContrasena nombre="confirmar" etiqueta={textos.confirmarContrasena} autocompletar="new-password"
          valor={confirmacion} onCambiar={setConfirmacion} />
        <RequisitosContrasena id={ID_REQUISITOS} clave={nueva} requisitos={evaluarRequisitos(nueva, confirmacion)} />
        {error && <p role="alert" className="note bad">{error}</p>}
        <button type="submit" className="btn btn-primary btn-block" disabled={ocupado}>
          {ocupado ? textos.guardando : textos.guardar}
        </button>
      </form>
    </PaginaAcceso>
  )
}
