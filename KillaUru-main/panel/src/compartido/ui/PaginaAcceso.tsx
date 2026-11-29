import { BotonTema } from './BotonTema'
import { FondoAndes } from './paisaje/FondoAndes'
import { LogoSenal } from './LogoSenal'

interface Props {
  /** Título de la tarjeta («Iniciar sesión», «Recuperar contraseña»…). */
  titulo: string
  /** Una línea bajo el título que dice qué hacer en esta pantalla. */
  descripcion?: string
  children: React.ReactNode
}

const VERSION = import.meta.env.VITE_VERSION ?? '0'

/**
 * Marco de las páginas públicas (login, recuperar, verificar, fijar contraseña): una tarjeta amplia y centrada sobre
 * el paisaje del corredor. Una sola pieza para que las cuatro se vean iguales. Estilos en `estilos/acceso.css`.
 */
export function PaginaAcceso({ titulo, descripcion, children }: Props) {
  return (
    <main id="contenido" className="acceso">
      <FondoAndes />
      <div className="acceso-tema"><BotonTema /></div>
      <div className="acceso-tarjeta">
        <header className="acceso-marca">
          <LogoSenal tamano={44} />
          <p className="acceso-producto">KillaUru Ops</p>
        </header>
        <div className="acceso-encabezado">
          <h1>{titulo}</h1>
          {descripcion && <p>{descripcion}</p>}
        </div>
        {children}
      </div>
      <footer className="acceso-pie">KillaUru Ops v{VERSION}. CRISSO DEV S.A.C.</footer>
    </main>
  )
}
