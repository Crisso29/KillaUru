package pe.killauru.app.sincronizacion.dominio

import java.time.Duration

/** Doble de [ProgramadorSincronizacion]: anota los envíos extra que se le piden. */
internal class ProgramadorFalso : ProgramadorSincronizacion {
    val reintentos = mutableListOf<Duration>()
    override fun programar() = Unit
    override fun reintentarEn(espera: Duration) {
        reintentos += espera
    }
}
