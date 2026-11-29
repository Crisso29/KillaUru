// Campo de correo de las pantallas de acceso: etiqueta visible unida a su input por `id`.
// La contraseña tiene su propio campo con el botón para mostrarla: `CampoContrasena`.
interface Props {
  nombre: string
  etiqueta: string
  valor: string
  onCambiar: (valor: string) => void
}

export function CampoAcceso({ nombre, etiqueta, valor, onCambiar }: Props) {
  return (
    <div className="field">
      <label htmlFor={nombre}>{etiqueta}</label>
      <input id={nombre} name={nombre} type="email" autoComplete="email" inputMode="email" required spellCheck={false}
        value={valor} onChange={(evento) => onCambiar(evento.target.value)} />
    </div>
  )
}
