import { useState } from 'react'
import { Icono } from './Icono'

interface Props {
  nombre: string
  etiqueta: string
  autocompletar: 'current-password' | 'new-password'
  valor: string
  onCambiar: (valor: string) => void
  /** Id del texto que describe el campo (por ejemplo, la lista de requisitos): se une con `aria-describedby`. */
  descripcion?: string
}

/**
 * Campo de contraseña con un botón para verla (patrón de los inicios de sesión actuales). El botón tiene un nombre
 * fijo, «Mostrar contraseña», y su estado lo da `aria-pressed` (WCAG 4.1.2); es `type="button"` para no enviar el
 * formulario. Mostrarla solo cambia el `type` del input: el valor nunca sale de React ni se guarda (FR-006).
 */
export function CampoContrasena({ nombre, etiqueta, autocompletar, valor, onCambiar, descripcion }: Props) {
  const [visible, setVisible] = useState(false)
  return (
    <div className="field">
      <label htmlFor={nombre}>{etiqueta}</label>
      <div className="campo-clave">
        <input id={nombre} name={nombre} type={visible ? 'text' : 'password'} autoComplete={autocompletar} required
          value={valor} onChange={(evento) => onCambiar(evento.target.value)} aria-describedby={descripcion}
          spellCheck={false} autoCapitalize="off" />
        <button type="button" className="campo-clave-ojo" aria-label="Mostrar contraseña" aria-pressed={visible}
          aria-controls={nombre} onClick={() => setVisible((antes) => !antes)}>
          <Icono nombre={visible ? 'eyeoff' : 'eye'} tamano={20} />
        </button>
      </div>
    </div>
  )
}
