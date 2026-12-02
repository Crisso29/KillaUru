// Periodo del Resumen (FR-016): 7, 14 o 30 días como radios reales, en la cabecera (diseño 2026-12)
import { TEXTOS_RESUMEN } from '../textos'

export type Dias = 7 | 14 | 30

const OPCIONES: Dias[] = [7, 14, 30]

interface Props {
  dias: Dias
  onCambio: (dias: Dias) => void
}

/** Radios ocultos con su texto visible: se eligen con el teclado y el lector anuncia «7 días», «14 días»… */
export function SelectorDias({ dias, onCambio }: Props) {
  return (
    <fieldset className="seg">
      <legend className="sr-only">Período</legend>
      {OPCIONES.map((opcion) => (
        <label key={opcion} className="seg-opcion">
          <input type="radio" name="dias-grafico" value={opcion} checked={dias === opcion}
            onChange={() => onCambio(opcion)} aria-label={`${opcion} días`} className="sr-only" />
          <span aria-hidden="true">{TEXTOS_RESUMEN.selector[`dias${opcion}`]}</span>
        </label>
      ))}
    </fieldset>
  )
}
