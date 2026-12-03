package pe.killauru.app.deteccion.datos

import android.content.Context
import android.location.Location
import kotlinx.coroutines.*
import pe.killauru.app.comun.dominio.Reloj
import pe.killauru.app.deteccion.dominio.*
import pe.killauru.app.sesion.dominio.CategoriaVehiculo
import pe.killauru.app.sesion.dominio.RepositorioPreferencias
import java.time.Instant
import javax.inject.Inject

/** FR-009, FR-010, R-020: conecta sensores, GPS, clasificador y casos de uso. */
internal class OrquestadorServicio @Inject constructor(
    @dagger.hilt.android.qualifiers.ApplicationContext private val context: Context,
    private val procesarVentana: ProcesarVentanaUseCase,
    private val detectarViaje: DetectorViaje,
    private val politicaDeteccion: PoliticaDeteccion,
    private val prefs: RepositorioPreferencias,
    private val reloj: Reloj,
    private val descomposicion: DescomposicionEjes,
    private val sensores: SensoresCelular,
) {
    private var scope: CoroutineScope? = null
    private var buffer: BufferVentanas? = null
    private var lectorSensores: LectorSensores? = null
    private var lectorGps: LectorGps? = null
    private var lectorBateria: LectorBateria? = null

    @Volatile private var ultimaUbicacion: Location? = null
    private var categoria: CategoriaVehiculo? = null
    private var soloVerMapa = false
    private var tienePermiso = true

    /** Enciende sensores y GPS; cada 5 s avisa por [onIndicador] el estado real para la notificación (FR-016). */
    fun iniciar(scope: CoroutineScope, onIndicador: (IndicadorEstado) -> Unit = {}) {
        this.scope = scope
        scope.launch { cargarPrefs() }
        lectorBateria = LectorBateria(context).also { it.iniciar() }
        val buf = crearBuffer(scope).also { buffer = it }
        val fila = FilaMuestras<Muestra>(scope) { buf.agregar(it.accel, it.gyro, it.utc) } // una a la vez, en orden
        lectorSensores = LectorSensores(context) { accel, gyro ->
            fila.enviar(Muestra(accel, gyro, reloj.ahoraConfiable() ?: Instant.EPOCH))
        }.also { it.iniciar() }
        lectorGps = LectorGps(context) { loc ->
            ultimaUbicacion = loc
            detectarViaje.registrar(loc.speed * 3.6 > 5.0, Instant.ofEpochMilli(loc.time), 0.0)
        }.also { it.iniciar(true) }
        scope.launch { while (isActive) { onIndicador(indicadorActual()); delay(INTERVALO_ESTADO_MS) } }
    }

    private fun crearBuffer(scope: CoroutineScope) = BufferVentanas(
        descomposicion = descomposicion,
        velocidadKmH = { ultimaUbicacion?.speed?.times(3.6f) ?: 0f },
        onVentana = { ventana ->
            val loc = ultimaUbicacion ?: return@BufferVentanas
            scope.launch { procesarConUbicacion(ventana, loc) }
        },
    )

    private fun indicadorActual(): IndicadorEstado {
        val loc = ultimaUbicacion
        val msDesdeFix = loc?.let { reloj.monotonico().toMillis() - it.elapsedRealtimeNanos / 1_000_000 }
        return EstadoServicio.indicador(msDesdeFix, (loc?.speed ?: 0f) * 3.6f, tienePermiso, soloVerMapa)
    }

    private suspend fun cargarPrefs() {
        categoria = prefs.obtenerCategoria()
        soloVerMapa = prefs.obtenerSoloVerMapa()
    }

    private suspend fun procesarConUbicacion(ventana: Ventana, loc: Location) {
        val estado = PoliticaDeteccion.EstadoDeteccion(
            categoria = categoria,
            soloVerMapa = soloVerMapa,
            enAhorro = false,
            tienePermiso = tienePermiso,
            tieneGiroscopio = sensores.tieneGiroscopio(),
        )
        if (!politicaDeteccion.puedeDetectar(estado)) return
        val fixUtc = Instant.ofEpochMilli(loc.time)
        val ahoraUtc = reloj.ahoraConfiable() ?: return
        procesarVentana.procesar(ventana, loc.latitude, loc.longitude,
            loc.accuracy.toDouble(), fixUtc, ahoraUtc)
    }

    private class Muestra(val accel: FloatArray, val gyro: FloatArray, val utc: Instant)

    private companion object {
        const val INTERVALO_ESTADO_MS = 5_000L
    }

    fun detener() {
        lectorSensores?.detener()
        lectorGps?.detener()
        lectorBateria?.detener()
        buffer?.limpiar()
    }
}
