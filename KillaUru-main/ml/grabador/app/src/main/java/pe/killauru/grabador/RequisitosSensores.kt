package pe.killauru.grabador

import android.content.Context
import android.content.pm.PackageManager

/**
 * Al abrir el Grabador: ¿este celular sirve para el dataset? Necesita acelerómetro y giroscopio que lleguen a 50 Hz
 * (el modelo usa los dos) y GPS. Es la primera revisión; la prueba del instrumento (R00) mide si miden bien.
 */
internal object RequisitosSensores {

    private const val RETARDO_50_HZ_US = 20_000
    private const val US_POR_S = 1_000_000

    data class Requisito(val nombre: String, val cumple: Boolean, val detalle: String)

    data class Revision(val requisitos: List<Requisito>) {
        val cumple: Boolean get() = requisitos.all { it.cumple }

        fun texto(): String = buildList {
            add(if (cumple) "Este celular CUMPLE para el dataset" else "Este celular NO CUMPLE para el dataset")
            requisitos.forEach { add("${if (it.cumple) "✓" else "✗"} ${it.nombre}: ${it.detalle}") }
        }.joinToString("\n")
    }

    /** Lo que trae este celular, para mostrarlo al abrir el Grabador. */
    fun deEsteCelular(context: Context) = revisar(
        SensoresGrabacion.fichas(context), context.packageManager.hasSystemFeature(PackageManager.FEATURE_LOCATION_GPS),
    )

    fun revisar(fichas: Map<String, FichaSensor>, tieneGps: Boolean) = Revision(listOf(
        sensor("Acelerómetro", fichas["acelerometro"]),
        sensor("Giroscopio", fichas["giroscopio"]),
        Requisito("GPS", tieneGps, if (tieneGps) "cumple" else "no tiene"),
    ))

    private fun sensor(nombre: String, ficha: FichaSensor?): Requisito {
        if (ficha == null) return Requisito(nombre, false, "no tiene")
        val retardo = ficha.retardoMinimoUs
        if (retardo <= 0 || retardo > RETARDO_50_HZ_US) {
            return Requisito(nombre, false, "no llega a 50 Hz")
        }
        return Requisito(nombre, true, "cumple (hasta ${US_POR_S / retardo} Hz)")
    }
}
