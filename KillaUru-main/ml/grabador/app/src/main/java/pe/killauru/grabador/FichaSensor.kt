package pe.killauru.grabador

import android.hardware.Sensor
import org.json.JSONObject

/**
 * Ficha del sensor que midió (ml/protocolo/validacion-instrumento.md): con ella se sabe que el dataset se grabó con el
 * mismo sensor que pasó la prueba del instrumento. Es el modelo del chip, no identifica al celular (FR-005).
 */
internal data class FichaSensor(
    val nombre: String,
    val fabricante: String,
    val resolucion: Float,
    val rangoMaximo: Float,
    val retardoMinimoUs: Int,
) {
    fun toJson(): JSONObject = JSONObject().apply {
        put("nombre", nombre)
        put("fabricante", fabricante)
        put("resolucion", resolucion.toDouble())
        put("rangoMaximo", rangoMaximo.toDouble())
        put("retardoMinimoUs", retardoMinimoUs)
    }

    companion object {
        fun de(sensor: Sensor) = FichaSensor(sensor.name, sensor.vendor, sensor.resolution, sensor.maximumRange,
            sensor.minDelay)
    }
}
