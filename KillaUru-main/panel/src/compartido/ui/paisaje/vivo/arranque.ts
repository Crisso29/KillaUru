const IGNORAR_S = 1 // lo primero que se ve puede tener una pausa de carga: no dice nada del equipo
const MEDIR_S = 3
const MINIMO_POR_SEGUNDO = 40

/**
 * ¿El equipo llega a 40 cuadros por segundo? Si no, el motor apaga el viento y el grano (versión ligera). Ignora el
 * primer segundo y mide los tres siguientes; decide una sola vez.
 */
export class Medidor {
  private transcurrido = 0
  private cuadros = 0
  private medidos = 0
  private decidido = false

  /** Anota la duración de un cuadro. Devuelve `true` (ligera) o `false` al decidir, y `null` mientras tanto. */
  anotar(segundos: number): boolean | null {
    if (this.decidido) return null
    const empieza = this.transcurrido
    this.transcurrido += segundos
    if (empieza < IGNORAR_S) return null
    this.cuadros++; this.medidos += segundos
    if (this.medidos < MEDIR_S) return null
    this.decidido = true
    return this.cuadros / this.medidos < MINIMO_POR_SEGUNDO
  }
}
