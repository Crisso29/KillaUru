// Cabecera de página del diseño 2026-12 (`.cab`): ceja, titular con el hallazgo y acciones a la derecha
interface Props {
  /** Nombre de la página: es el h1 (lo que anuncian los lectores de pantalla y buscan las pruebas E2E). */
  nombre: string
  /** Lo que sigue al nombre en la ceja, p. ej. «Cuentas de administradores y conductores registrados.» */
  descripcion?: string
  /** Una frase que dice lo más importante de la página con datos reales (p. ej. «Hay 5 anomalías activas.»). */
  titular?: string
  acciones?: React.ReactNode
  /** Línea opcional bajo el titular (p. ej. los indicadores). */
  children?: React.ReactNode
}

/**
 * Las páginas del panel abren igual: arriba a la izquierda, en gris, el nombre y para qué sirve; debajo, en grande, el
 * hallazgo. Así el administrador entiende la pantalla sin leer las tablas.
 */
export function CabeceraPagina({ nombre, descripcion, titular, acciones, children }: Props) {
  return (
    <header className="cab">
      <div className="cab-texto">
        <div className="ceja"><h1>{nombre}</h1>{descripcion && <><span aria-hidden="true">·</span><span>{descripcion}</span></>}</div>
        {titular && <p className="titular">{titular}</p>}
        {children}
      </div>
      {acciones && <div className="cab-acciones">{acciones}</div>}
    </header>
  )
}
