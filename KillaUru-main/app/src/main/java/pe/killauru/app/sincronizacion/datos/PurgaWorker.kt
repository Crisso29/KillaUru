package pe.killauru.app.sincronizacion.datos

import android.content.Context
import androidx.hilt.work.HiltWorker
import androidx.work.CoroutineWorker
import androidx.work.WorkerParameters
import dagger.assisted.Assisted
import dagger.assisted.AssistedInject
import pe.killauru.app.sincronizacion.dominio.PurgarLocalUseCase

/** FR-023: purga diaria de lo que el celular ya no necesita (los límites y la hora confiable, en el caso de uso). */
@HiltWorker
internal class PurgaWorker @AssistedInject constructor(
    @Assisted ctx: Context,
    @Assisted params: WorkerParameters,
    private val purgar: PurgarLocalUseCase,
) : CoroutineWorker(ctx, params) {

    override suspend fun doWork(): Result {
        purgar.ejecutar()
        return Result.success()
    }
}
