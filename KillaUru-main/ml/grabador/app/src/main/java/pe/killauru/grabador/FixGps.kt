package pe.killauru.grabador

/**
 * Una lectura del GPS tal como va a `gps.csv`. La altitud se guarda por si acaso, para trabajos futuros (subidas y
 * bajadas); si el GPS no la da, las columnas quedan vacías y no con un cero que parecería medido.
 */
internal data class FixGps(
    val tNs: Long,
    val utcMs: Long,
    val lat: Double,
    val lon: Double,
    val precisionM: Float,
    val velocidadMs: Float,
    val rumbo: Float,
    val altitudM: Double?,
    val precisionAltitudM: Float?,
) {
    fun filaCsv(): String =
        "$tNs,$utcMs,$lat,$lon,$precisionM,$velocidadMs,$rumbo,${altitudM ?: ""},${precisionAltitudM ?: ""}"
}
