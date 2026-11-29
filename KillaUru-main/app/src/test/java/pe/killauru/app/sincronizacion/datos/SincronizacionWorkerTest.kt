package pe.killauru.app.sincronizacion.datos

import androidx.work.NetworkType
import androidx.work.WorkInfo
import kotlinx.coroutines.runBlocking
import org.junit.After
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import pe.killauru.app.sincronizacion.datos.EntornoSincronizacion.Companion.PENDING
import pe.killauru.app.sincronizacion.datos.EntornoSincronizacion.Companion.SYNCED
import java.time.Duration
import kotlin.test.assertEquals
import kotlin.test.assertNotEquals
import kotlin.test.assertTrue

/**
 * T062 · FR-028, FR-036; R-009: el envío con WorkManager real (de prueba). Sin red no corre; tras un 500 queda
 * programado otro envío con la espera del escalón; si la red vuelve, esa espera se reemplaza por una de ≤ 60 s.
 */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [33])
class SincronizacionWorkerTest {
    private val e = EntornoSincronizacion()

    @After
    fun cerrar() = e.cerrar()

    @Test
    fun `sin red espera y con red sube lo pendiente`() {
        // Arrange
        e.pendientes("a", "b")
        e.programador.eventoGuardado()
        val trabajo = e.reintento()

        // Act
        val antes = e.estadoDe(trabajo.id)
        e.correr(trabajo.id)

        // Assert
        assertEquals(NetworkType.CONNECTED, trabajo.constraints.requiredNetworkType)
        assertEquals(WorkInfo.State.ENQUEUED, antes)
        assertEquals(1, e.api.llamadas.get())
        assertEquals(2, e.contar(SYNCED))
    }

    @Test
    fun `tras un 500 queda otro envío con la espera del escalón`() {
        // Arrange
        e.pendientes("a")
        e.api.responder = ApiDePrueba::error500
        e.programador.eventoGuardado()
        val primero = e.reintento()

        // Act
        e.correr(primero.id)

        // Assert: 30 s − 25 % (azar en 0), con red como condición; el evento vuelve a esperar.
        val siguiente = e.reintento()
        assertNotEquals(primero.id, siguiente.id)
        assertEquals(22_500, siguiente.initialDelayMillis)
        assertEquals(NetworkType.CONNECTED, siguiente.constraints.requiredNetworkType)
        assertEquals(1, e.estado.pasoGuardado)
        assertEquals(1, e.contar(PENDING))
    }

    @Test
    fun `si la red vuelve, la espera larga se cambia por una de 60 s o menos y se envía`() {
        // Arrange: ya iba por el escalón de 30 min (− 25 % = 22,5 min).
        e.pendientes("a")
        e.estado.pasoGuardado = 3
        e.api.responder = ApiDePrueba::error500
        e.programador.eventoGuardado()
        e.correr(e.reintento().id)
        val largo = e.reintento()
        e.api.responder = ApiDePrueba::aceptarTodo
        e.vigia.escuchar { runBlocking { e.reanudar.ejecutar() } }

        // Act
        e.redSeVaYVuelve()
        val corto = e.reintento()
        e.reloj.ahora = e.reloj.ahora.plus(Duration.ofMillis(corto.initialDelayMillis))
        e.driver.setInitialDelayMet(corto.id)
        e.correr(corto.id)

        // Assert
        assertEquals(1_350_000, largo.initialDelayMillis)
        assertTrue(corto.initialDelayMillis <= 60_000)
        assertEquals(0, e.estado.pasoGuardado)
        assertEquals(1, e.contar(SYNCED))
    }
}
