package pe.killauru.grabador

/** Un paso de la prueba del instrumento: qué hacer con el celular y cuántos segundos se mide. */
internal data class PasoPrueba(val nombre: String, val instruccion: String, val duracionS: Int)

internal enum class FasePrueba { ACOMODAR, MEDIR, TERMINADA }

/** Dónde va la prueba: el paso, si se acomoda o se mide, y cuántos segundos le quedan a esa fase. */
internal data class MomentoPrueba(val paso: PasoPrueba?, val fase: FasePrueba, val restanteS: Int)

/**
 * La prueba guiada del instrumento (ml/protocolo/validacion-instrumento.md). Los nombres y las duraciones son los de
 * `ml/config/instrumento.yaml`; si cambian allá, cambian aquí. Cada paso da [ACOMODAR_S] para oír la instrucción y poner el
 * celular, y luego mide; al empezar a medir se pone la marca `prueba-<paso>`.
 */
internal object PruebaGuiada {
    const val ACOMODAR_S = 8 // alcanza para oír la instrucción y acomodar el celular
    const val VOZ_FIN = "Listo. Prueba terminada. Ya puedes tomar el celular."
    val PASOS = listOf(
        PasoPrueba("quieto", "Boca arriba sobre la mesa. No lo toques ni muevas la mesa.", 60),
        PasoPrueba("z-arriba", "Boca arriba: la pantalla mira al cielo.", 10),
        PasoPrueba("z-abajo", "Boca abajo: la pantalla mira a la mesa.", 10),
        PasoPrueba("x-arriba", "De canto, apoyado en un libro o una caja, con el borde derecho arriba.", 10),
        PasoPrueba("x-abajo", "De canto, apoyado en un libro o una caja, con el borde izquierdo arriba.", 10),
        PasoPrueba("y-arriba", "Parado sobre su base, apoyado en un libro o una caja, con la cámara arriba.", 10),
        PasoPrueba("y-abajo", "De cabeza, apoyado en un libro o una caja, con la base arriba.", 10),
        PasoPrueba("giro", "Boca arriba en la mesa. Con el pitido, gíralo sin levantarlo, como un volante, una vuelta completa, despacio, y suéltalo.", 15),
    )
    val DURACION_TOTAL_S = PASOS.sumOf { ACOMODAR_S + it.duracionS }

    fun momento(ms: Long): MomentoPrueba {
        var inicioMs = 0L
        for (paso in PASOS) {
            val medirMs = inicioMs + ACOMODAR_S * 1_000L
            val finMs = medirMs + paso.duracionS * 1_000L
            if (ms < medirMs) return MomentoPrueba(paso, FasePrueba.ACOMODAR, segundos(medirMs - ms))
            if (ms < finMs) return MomentoPrueba(paso, FasePrueba.MEDIR, segundos(finMs - ms))
            inicioMs = finMs
        }
        return MomentoPrueba(null, FasePrueba.TERMINADA, 0)
    }

    /** Lo que dice la voz al empezar a acomodar: boca abajo o de canto no se ve la pantalla. */
    fun vozAlAcomodar(paso: PasoPrueba): String = "Paso ${PASOS.indexOf(paso) + 1} de ${PASOS.size}. ${paso.instruccion}"

    /** Las marcas cuyo inicio de medición cayó entre la lectura anterior del reloj (excluida) y esta (incluida). */
    fun marcasEntre(desdeMs: Long, hastaMs: Long): List<String> = iniciosDeMedicion()
        .filter { (_, inicioMs) -> inicioMs in (desdeMs + 1)..hastaMs }
        .map { (paso, _) -> "prueba-${paso.nombre}" }

    private fun iniciosDeMedicion(): List<Pair<PasoPrueba, Long>> {
        var inicioMs = 0L
        return PASOS.map { paso ->
            val medirMs = inicioMs + ACOMODAR_S * 1_000L
            inicioMs = medirMs + paso.duracionS * 1_000L
            paso to medirMs
        }
    }

    private fun segundos(ms: Long) = ((ms + 999) / 1_000).toInt()
}
