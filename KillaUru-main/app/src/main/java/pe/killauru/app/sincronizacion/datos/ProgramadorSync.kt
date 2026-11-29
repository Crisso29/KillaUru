package pe.killauru.app.sincronizacion.datos

import android.content.Context
import androidx.work.Constraints
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import java.time.Duration
import java.util.concurrent.TimeUnit
import pe.killauru.app.deteccion.dominio.AvisoEventoNuevo
import pe.killauru.app.sincronizacion.dominio.ProgramadorSincronizacion
import javax.inject.Inject

/** FR-022, FR-028, FR-035, FR-036: programa con WorkManager el envío periódico, el de reintento o evento nuevo, y la purga. */
internal class ProgramadorSync @Inject constructor(
    @dagger.hilt.android.qualifiers.ApplicationContext private val context: Context,
) : ProgramadorSincronizacion, AvisoEventoNuevo {

    private companion object {
        const val TRABAJO_SYNC = "killauru_sync"
        const val TRABAJO_PURGA = "killauru_purga"
        const val TRABAJO_REINTENTO = "killauru_sync_reintento"
    }

    private val conRed = Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build()

    override fun programar() {
        val wm = WorkManager.getInstance(context)
        val sync = PeriodicWorkRequestBuilder<SincronizacionWorker>(15, TimeUnit.MINUTES)
            .setConstraints(conRed)
            .build()
        wm.enqueueUniquePeriodicWork(TRABAJO_SYNC, ExistingPeriodicWorkPolicy.KEEP, sync)
        val purga = PeriodicWorkRequestBuilder<PurgaWorker>(1, TimeUnit.DAYS).build()
        wm.enqueueUniquePeriodicWork(TRABAJO_PURGA, ExistingPeriodicWorkPolicy.KEEP, purga)
    }

    // R-009: REPLACE + setInitialDelay. El periódico de 15 min puede despertar antes, pero no manda nada:
    // SincronizarEventosUseCase respeta el «no antes de» guardado.
    // R-009: un evento nuevo pide un envío sin espera. KEEP: si ya hay uno programado (quizá con la espera que
    // pidió el servidor), se respeta ese; SincronizarEventosUseCase manda también el evento nuevo.
    override fun eventoGuardado() {
        val envio = OneTimeWorkRequestBuilder<SincronizacionWorker>().setConstraints(conRed).build()
        WorkManager.getInstance(context).enqueueUniqueWork(TRABAJO_REINTENTO, ExistingWorkPolicy.KEEP, envio)
    }

    override fun reintentarEn(espera: Duration) {
        val reintento = OneTimeWorkRequestBuilder<SincronizacionWorker>()
            .setInitialDelay(espera)
            .setConstraints(conRed)
            .build()
        WorkManager.getInstance(context).enqueueUniqueWork(TRABAJO_REINTENTO, ExistingWorkPolicy.REPLACE, reintento)
    }
}
