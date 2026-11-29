package pe.killauru.app.sincronizacion.dominio

import java.time.Instant

/**
 * Puerto: lo que la app recuerda de los reintentos entre una sincronización y otra (FR-035, FR-036; R-009).
 * Sobrevive al cierre de la app: si el servidor pidió 2 h, reiniciar el celular no las salta.
 */
internal interface EstadoReintentos {
    /** Escalón actual de la escalera de FR-036 (0 = 30 s). */
    suspend fun paso(): Int

    /** Antes de este instante no se manda nada; null = sin espera pendiente. */
    suspend fun noAntesDe(): Instant?

    suspend fun guardar(paso: Int, noAntesDe: Instant?)
}
