import { Icono } from '@/compartido/ui'
import type { Requisito } from '../modelo/requisitos'
import { nivelFuerza } from '../modelo/fuerza'
import { NOMBRE_FUERZA, TEXTO_REQUISITO, TEXTOS_CUENTA as textos } from '../textos'

interface Props {
  /** Id de la sección: el campo de la nueva contraseña la nombra en `aria-describedby`. */
  id: string
  clave: string
  requisitos: readonly Requisito[]
}

/**
 * Requisitos con check, en vivo mientras se escribe. Los obligatorios son los del servidor (D13); los recomendados
 * solo orientan. Cada fila dice en texto si se cumple (lector de pantalla) además del ícono y el color (WCAG 1.4.1).
 */
export function RequisitosContrasena({ id, clave, requisitos }: Props) {
  return (
    <section id={id} className="requisitos" aria-label={textos.tituloRequisitos}>
      <Medidor clave={clave} />
      <Grupo titulo={textos.tituloObligatorios} requisitos={requisitos.filter((requisito) => requisito.obligatorio)} />
      <Grupo titulo={textos.tituloRecomendados} requisitos={requisitos.filter((requisito) => !requisito.obligatorio)} />
    </section>
  )
}

function Grupo({ titulo, requisitos }: { titulo: string; requisitos: readonly Requisito[] }) {
  const nombreLista = requisitos.some((requisito) => requisito.obligatorio) ? `Requisitos: ${titulo}` : titulo
  return (
    <div>
      <h2>{titulo}</h2>
      <ul aria-label={nombreLista}>
        {requisitos.map((requisito) => (
          <li key={requisito.id} data-cumple={requisito.cumple} data-obligatorio={requisito.obligatorio}>
            <Icono nombre={requisito.cumple ? 'check' : 'circle'} tamano={18} />
            <span>{TEXTO_REQUISITO[requisito.id]}</span>
            <span className="sr-only">{requisito.cumple ? 'cumplido' : 'pendiente'}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function Medidor({ clave }: { clave: string }) {
  const nivel = nivelFuerza(clave)
  return (
    <div className="medidor" data-nivel={nivel} role="meter" aria-label={textos.etiquetaMedidor}
      aria-valuemin={0} aria-valuemax={4} aria-valuenow={nivel} aria-valuetext={NOMBRE_FUERZA[nivel]}>
      <div className="medidor-barras" aria-hidden="true"><i /><i /><i /><i /></div>
      <p aria-hidden="true">{textos.etiquetaMedidor}: {NOMBRE_FUERZA[nivel]}</p>
    </div>
  )
}
