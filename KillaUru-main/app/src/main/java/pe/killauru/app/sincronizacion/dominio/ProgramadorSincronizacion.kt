package pe.killauru.app.sincronizacion.dominio

import java.time.Duration

/** FR-022, FR-023: puerto para dejar programados el envío periódico de eventos y la purga diaria. */
internal interface ProgramadorSincronizacion {
    fun programar()

    /** FR-035, FR-036: un envío extra dentro de [espera] (reemplaza al que estuviera pendiente). */
    fun reintentarEn(espera: Duration)
}
