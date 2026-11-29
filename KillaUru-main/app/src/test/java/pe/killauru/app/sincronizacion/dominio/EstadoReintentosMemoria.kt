package pe.killauru.app.sincronizacion.dominio

import java.time.Instant

/** Doble de [EstadoReintentos]: el paso y el «no antes de» viven en memoria. */
internal class EstadoReintentosMemoria(
    var pasoGuardado: Int = 0,
    var noAntesDeGuardado: Instant? = null,
) : EstadoReintentos {
    override suspend fun paso() = pasoGuardado
    override suspend fun noAntesDe() = noAntesDeGuardado
    override suspend fun guardar(paso: Int, noAntesDe: Instant?) {
        pasoGuardado = paso
        noAntesDeGuardado = noAntesDe
    }
}
