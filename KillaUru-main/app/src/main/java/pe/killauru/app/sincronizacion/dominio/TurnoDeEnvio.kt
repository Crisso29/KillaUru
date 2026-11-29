package pe.killauru.app.sincronizacion.dominio

import kotlinx.coroutines.sync.Mutex
import javax.inject.Inject
import javax.inject.Singleton

/**
 * FR-038: un solo envío de lotes a la vez. El periódico de 15 min, el reintento y el de «volvió la red» pueden
 * despertar juntos; el que llega segundo no manda nada, porque el primero ya está enviando lo pendiente.
 */
@Singleton
internal class TurnoDeEnvio @Inject constructor() {
    private val candado = Mutex()

    val ocupado: Boolean get() = candado.isLocked

    /** Corre [bloque] si nadie más está enviando; si no, devuelve null sin esperar. */
    suspend fun <T> siEstaLibre(bloque: suspend () -> T): T? {
        if (!candado.tryLock()) return null
        try {
            return bloque()
        } finally {
            candado.unlock()
        }
    }
}
