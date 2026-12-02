// Placa de kilómetro (diseño 2026-12, `.placa`): el hito vial con «km» arriba y el número entero abajo
interface Props {
  km: number
  /** La placa grande encabeza un detalle (Moderación); la normal acompaña cada fila de una lista. */
  grande?: boolean
}

/** Es decorativa: el km exacto (con decimal) siempre está escrito al lado, así que el lector de pantalla la salta. */
export function PlacaKm({ km, grande = false }: Props) {
  return (
    <span className={grande ? 'placa placa--grande' : 'placa'} aria-hidden="true">
      <small>km</small><b>{Math.floor(km)}</b>
    </span>
  )
}
