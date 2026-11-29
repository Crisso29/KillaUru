package pe.killauru.app.sincronizacion.dominio

/** Puerto: número al azar en [0, 1] para el jitter (FR-035, FR-036). Se inyecta para que las pruebas lo fijen. */
internal fun interface Uniforme {
    fun siguiente(): Double
}
