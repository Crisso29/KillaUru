package pe.killauru.app

import android.app.Application
import androidx.hilt.work.HiltWorkerFactory
import androidx.work.Configuration
import dagger.hilt.android.HiltAndroidApp
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch
import pe.killauru.app.comun.dominio.IniciarApp
import pe.killauru.app.sincronizacion.datos.VigiaRed
import pe.killauru.app.sincronizacion.dominio.ReanudarAlVolverRedUseCase
import javax.inject.Inject

/**
 * T024, T072: Application con Hilt y WorkManager a demanda (FR-028). Al arrancar ejecuta [IniciarApp] fuera del hilo
 * principal: recupera los envíos cortados, programa la sincronización y la purga, y comprueba el mapa.
 */
@HiltAndroidApp
internal class KillaUruApp : Application(), Configuration.Provider {
    @Inject lateinit var workerFactory: HiltWorkerFactory
    @Inject lateinit var iniciarApp: IniciarApp
    @Inject lateinit var vigiaRed: VigiaRed
    @Inject lateinit var reanudar: ReanudarAlVolverRedUseCase

    private val alcance = CoroutineScope(SupervisorJob() + Dispatchers.Default)

    override fun onCreate() {
        super.onCreate() // Hilt inyecta aquí
        alcance.launch { iniciarApp.ejecutar() }
        // FR-028, R-009: el vigía vive con el proceso; el servicio de detección corre en este mismo proceso.
        vigiaRed.escuchar { alcance.launch { reanudar.ejecutar() } }
    }

    override val workManagerConfiguration: Configuration
        get() = Configuration.Builder()
            .setWorkerFactory(workerFactory)
            .build()
}
