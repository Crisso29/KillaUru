package pe.killauru.app.deteccion.dominio

/**
 * FR-016, R-032 — el estado que muestra la notificación de la detección, con lo que pasa de verdad: si llegan fixes
 * del GPS y si el vehículo va en marcha (RN-03, más de 5 km/h).
 */
internal object EstadoServicio {
    /** Un fix más viejo que esto ya no cuenta: el GPS se perdió (túnel, bajo techo). */
    const val FIX_VIGENTE_MS = 10_000L
    private const val KMH_EN_MARCHA = 5f

    fun indicador(msDesdeFix: Long?, velocidadKmh: Float, tienePermiso: Boolean, soloVerMapa: Boolean) =
        IndicadorEstado.calcular(
            servicioActivo = true,
            tienePermiso = tienePermiso,
            tieneGps = msDesdeFix != null && msDesdeFix <= FIX_VIGENTE_MS,
            enAhorro = false,
            soloVerMapa = soloVerMapa,
            velocidadOk = velocidadKmh > KMH_EN_MARCHA,
        )
}
