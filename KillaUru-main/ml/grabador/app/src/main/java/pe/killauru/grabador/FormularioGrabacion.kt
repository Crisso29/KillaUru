package pe.killauru.grabador

import java.time.LocalDate
import java.time.format.DateTimeFormatter

/** Datos del celular que van al `meta.json`, sin nada que lo identifique (FR-005). */
internal data class Aparato(val marcaModelo: String, val ramGb: Int, val android: String)

/**
 * T019 / FR-002, FR-003, FR-006 y `formato-grabacion.md`: lo que el equipo llena antes de grabar. Da el nombre de la
 * carpeta (`AAAAMMDD-Rxx-Cx`) y el `meta.json`; con un valor fuera de la lista no se graba.
 */
internal data class FormularioGrabacion(
    val recorrido: String,
    val celular: String,
    val vehiculo: String,
    val soporteTipo: String,
    val soportePosicion: String,
    val sentido: String,
    val anioLanzamiento: Int,
) {
    /** Qué está mal escrito, en palabras del equipo; vacío si se puede grabar. */
    fun errores(): List<String> = buildList {
        if (!recorrido.matches(Regex("""R\d{2}"""))) add("Recorrido: escribe R y dos cifras, por ejemplo R03.")
        if (!celular.matches(Regex("""C\d"""))) add("Celular: escribe C y una cifra, por ejemplo C2.")
        if (!vehiculo.matches(Regex("""V\d"""))) add("Vehículo: escribe V y una cifra, por ejemplo V1.")
        if (soporteTipo !in SOPORTES) add("Soporte: elige rejilla, parabrisas, tablero o cd.")
        if (sentido !in SENTIDOS) add("Sentido: elige Ayacucho → Vinchos o Vinchos → Ayacucho.")
        if (anioLanzamiento !in ANIOS) add("Año del celular: entre 2015 y 2030.")
    }

    fun grabacionId(fecha: LocalDate): String = "${fecha.format(DateTimeFormatter.BASIC_ISO_DATE)}-$recorrido-$celular"

    /** El nombre de carpeta que aún no existe: el de siempre, o con `-2`, `-3`… para no borrar otra del mismo día. */
    fun grabacionId(fecha: LocalDate, existe: (String) -> Boolean): String {
        val base = grabacionId(fecha)
        return generateSequence(1) { it + 1 }.map { if (it == 1) base else "$base-$it" }.first { !existe(it) }
    }

    /** La prueba del instrumento se graba como recorrido R00, que nunca entra al dataset. */
    fun paraPruebaDeInstrumento() = copy(recorrido = RECORRIDO_PRUEBA)

    fun metadatos(
        fecha: LocalDate,
        aparato: Aparato,
        grabadorVersion: String,
        sensores: Map<String, FichaSensor> = emptyMap(),
        gpsProveedor: String = "gps",
        grabacionId: String = grabacionId(fecha),
    ) = Metadatos(
        grabacionId = grabacionId,
        recorrido = recorrido,
        grabadorVersion = grabadorVersion,
        celularAlias = celular,
        celularMarcaModelo = aparato.marcaModelo,
        celularRamGb = aparato.ramGb,
        celularAnioLanzamiento = anioLanzamiento,
        celularAndroid = aparato.android,
        vehiculoAlias = vehiculo,
        soporteTipo = soporteTipo,
        soportePosicion = soportePosicion,
        tramoKmInicio = KM_INICIO,
        tramoKmFin = KM_FIN,
        tramoSentido = sentido,
        fecha = fecha.toString(),
        esCelularVideo = false, // el celular de video (CameraX) queda para después
        sensores = sensores,
        gpsProveedor = gpsProveedor,
    )

    companion object {
        val SOPORTES = listOf("rejilla", "parabrisas", "tablero", "cd")
        val SENTIDOS = listOf("AyacuchoVinchos", "VinchosAyacucho")
        private val ANIOS = 2015..2030
        const val KM_INICIO = 268.0 // tramo Ayacucho–Vinchos (FR-006)
        const val KM_FIN = 335.073
        const val RECORRIDO_PRUEBA = "R00"
    }
}

/** FR-002: la grabación se inicia y se detiene solo con el vehículo detenido (menos de 5 km/h). */
internal object VehiculoDetenido {
    // En marcha = más de 5 km/h (RN-03). Con el carro parado el GPS marca hasta ~3,5 km/h de ruido: con el límite
    // anterior de 1 km/h casi nunca dejaba detener la grabación (C1, 2026-12-03).
    private const val KMH_EN_MARCHA = 5f

    fun sePuedeTocar(velocidadKmh: Float): Boolean = velocidadKmh < KMH_EN_MARCHA
}
