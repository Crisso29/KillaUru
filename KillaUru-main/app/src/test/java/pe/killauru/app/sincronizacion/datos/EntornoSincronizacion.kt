package pe.killauru.app.sincronizacion.datos

import android.content.Context
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.os.Looper
import androidx.test.core.app.ApplicationProvider
import androidx.work.Configuration
import androidx.work.ListenableWorker
import androidx.work.WorkInfo
import androidx.work.WorkManager
import androidx.work.WorkerFactory
import androidx.work.WorkerParameters
import androidx.work.testing.SynchronousExecutor
import androidx.work.testing.WorkManagerTestInitHelper
import kotlinx.coroutines.runBlocking
import org.robolectric.Shadows.shadowOf
import org.robolectric.shadows.ShadowNetworkCapabilities
import pe.killauru.app.comun.datos.CargadorParametros
import pe.killauru.app.comun.dominio.Reloj
import pe.killauru.app.deteccion.datos.RepositorioEventosRoom
import pe.killauru.app.sincronizacion.dominio.ContadorRechazosEnMemoria
import pe.killauru.app.sincronizacion.dominio.EnviarLoteUseCase
import pe.killauru.app.sincronizacion.dominio.EstadoReintentosMemoria
import pe.killauru.app.sincronizacion.dominio.ReanudarAlVolverRedUseCase
import pe.killauru.app.sincronizacion.dominio.SincronizarEventosUseCase
import pe.killauru.app.sincronizacion.dominio.TurnoDeEnvio
import pe.killauru.app.sincronizacion.dominio.Uniforme
import pe.killauru.app.soporte.bdEnMemoriaConReglas
import pe.killauru.app.soporte.eventoGuardado
import java.io.File
import java.time.Duration
import java.time.Instant
import java.util.UUID
import kotlin.test.fail

/** Reloj que la prueba adelanta a mano (lo que el celular viviría esperando). */
internal class RelojAjustable(var ahora: Instant) : Reloj {
    override fun ahoraConfiable(): Instant = ahora
    override fun monotonico(): Duration = Duration.ZERO
    override suspend fun anclarGps(utc: Instant, elapsed: Duration) = Unit
    override suspend fun anclarServidor(utc: Instant) = Unit
}

/**
 * T062: el envío de la app con WorkManager de prueba (`TestDriver`), el `ProgramadorSync` y el `VigiaRed` reales,
 * Room en memoria con los disparadores de la app y el caso de uso real. Solo el servidor ([ApiDePrueba]), el reloj,
 * las preferencias y el azar son dobles: el azar en 0 hace exacta la espera (30 s − 25 % = 22,5 s).
 */
internal class EntornoSincronizacion {
    val context: Context = ApplicationProvider.getApplicationContext()
    val bd = bdEnMemoriaConReglas(context)
    val reloj = RelojAjustable(Instant.parse("2026-11-29T12:00:00Z"))
    val api = ApiDePrueba()
    val estado = EstadoReintentosMemoria()
    val prefs = PreferenciasContadas()
    val programador = ProgramadorSync(context)
    val vigia = VigiaRed(context)
    private val turno = TurnoDeEnvio()
    private val parametros = requireNotNull(CargadorParametros.cargar(File("src/main/assets/parametros.json").readText()))
    private val repo = RepositorioEventosRoom(bd.eventoDao()) { reloj.ahora.toEpochMilli() }
    private val sincronizar = SincronizarEventosUseCase(
        repo, EnviarLoteUseCase(api, repo, ContadorRechazosEnMemoria()), parametros, reloj, estado, Uniforme { 0.0 }, turno,
    )
    val reanudar = ReanudarAlVolverRedUseCase(estado, programador, turno, reloj, Uniforme { 0.5 }, Duration.ofSeconds(60))

    init {
        conRed()
        val config = Configuration.Builder().setExecutor(SynchronousExecutor()).setWorkerFactory(fabrica()).build()
        WorkManagerTestInitHelper.initializeTestWorkManager(context, config)
    }

    val wm: WorkManager get() = WorkManager.getInstance(context)
    val driver get() = requireNotNull(WorkManagerTestInitHelper.getTestDriver(context))

    /** Solo crea el trabajador de envío; la purga diaria (que también agenda `programar`) no se prueba aquí. */
    private fun fabrica() = object : WorkerFactory() {
        override fun createWorker(appContext: Context, workerClassName: String, workerParameters: WorkerParameters): ListenableWorker? =
            if (workerClassName == SincronizacionWorker::class.java.name) {
                SincronizacionWorker(appContext, workerParameters, sincronizar, prefs, vigia, programador)
            } else {
                null
            }
    }

    private fun conRed() {
        val cm = context.getSystemService(ConnectivityManager::class.java)
        val capacidades = ShadowNetworkCapabilities.newInstance()
        shadowOf(capacidades).addCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
        shadowOf(cm).setNetworkCapabilities(cm.activeNetwork, capacidades)
    }

    /** Android avisa que se perdió la red y que volvió (lo que oye `VigiaRed.escuchar`). */
    fun redSeVaYVuelve() {
        val cm = context.getSystemService(ConnectivityManager::class.java)
        val red = cm.activeNetwork!!
        shadowOf(cm).networkCallbacks.toList().forEach { it.onLost(red); it.onAvailable(red) }
    }

    fun pendientes(vararg ids: String) = runBlocking {
        ids.forEach { bd.eventoDao().insertar(eventoGuardado(it, "conductor", reloj.ahora.minusSeconds(3_600).toEpochMilli())) }
    }

    fun contar(estado: Int): Int = bd.openHelper.readableDatabase
        .query("SELECT COUNT(*) FROM evento WHERE estado = $estado").use { it.moveToFirst(); it.getInt(0) }

    fun trabajos(nombre: String): List<WorkInfo> = wm.getWorkInfosForUniqueWork(nombre).get()

    /** El envío único (evento nuevo, reintento o vuelta de la red) que está esperando. */
    fun reintento(): WorkInfo = trabajos(TRABAJO_REINTENTO).single { !it.state.isFinished }

    fun estadoDe(id: UUID): WorkInfo.State = requireNotNull(wm.getWorkInfoById(id).get()).state

    /** Terminó, o ya no existe: `REPLACE` borra el trabajo que reemplaza (el que pidió el reintento). */
    fun terminado(id: UUID): Boolean = wm.getWorkInfoById(id).get()?.state?.isFinished ?: true

    /** Cumple la condición de red del trabajo y espera a que termine (el trabajador corre en otro hilo). */
    fun correr(id: UUID) {
        driver.setAllConstraintsMet(id)
        esperarHasta { terminado(id) }
    }

    fun esperarHasta(condicion: () -> Boolean) {
        repeat(500) {
            shadowOf(Looper.getMainLooper()).idle()
            if (condicion()) return
            Thread.sleep(10)
        }
        fail("No se cumplió la condición en 5 s")
    }

    fun cerrar() {
        WorkManagerTestInitHelper.closeWorkDatabase()
        bd.close()
    }

    companion object {
        const val TRABAJO_SYNC = "killauru_sync"
        const val TRABAJO_REINTENTO = "killauru_sync_reintento"
        const val PENDING = 0
        const val ENVIANDO = 1
        const val SYNCED = 2
    }
}
