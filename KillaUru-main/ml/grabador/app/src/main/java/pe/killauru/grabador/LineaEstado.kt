package pe.killauru.grabador

import kotlin.math.roundToInt

/**
 * Lo que dice la línea de estado de la pantalla. Un aviso («Marca guardada.», «Detén el vehículo…») queda a la vista
 * [avisoMs] encima del estado normal; antes el refresco de cada segundo lo borraba y parecía que el botón no hacía nada
 * (C1, 2026-12-03).
 */
internal class LineaEstado(private val avisoMs: Long = 3_000) {

    private var aviso: String? = null
    private var hastaMs = 0L

    fun avisar(mensaje: String, ahoraMs: Long) {
        aviso = mensaje
        hastaMs = ahoraMs + avisoMs
    }

    fun texto(carpeta: String?, velocidadKmh: Float, ahoraMs: Long): String {
        val vel = "Velocidad GPS: ${velocidadKmh.roundToInt()} km/h"
        val normal = if (carpeta != null) "● Grabando $carpeta\n$vel" else "Detenido, listo para grabar\n$vel"
        return aviso?.takeIf { ahoraMs < hastaMs }?.let { "$it\n$normal" } ?: normal
    }
}
