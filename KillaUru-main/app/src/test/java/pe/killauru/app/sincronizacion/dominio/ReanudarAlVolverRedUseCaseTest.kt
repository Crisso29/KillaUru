package pe.killauru.app.sincronizacion.dominio

import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.launch
import kotlinx.coroutines.test.runTest
import pe.killauru.app.comun.dominio.Reloj
import java.time.Duration
import java.time.Instant
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull
import kotlin.test.assertTrue

/**
 * T071 · FR-028, RNF-33, R-009: al volver la red la escalera vuelve a 0 y el envío sale en ≤ 60 s
 * (en un momento al azar dentro de esa ventana, para que no vuelvan todos los celulares a la vez).
 */
class ReanudarAlVolverRedUseCaseTest {

    private val ahora = Instant.parse("2026-11-28T12:00:00Z")

    private class RelojFijo(private val ahora: Instant?) : Reloj {
        override fun ahoraConfiable() = ahora
        override fun monotonico() = Duration.ZERO
        override suspend fun anclarGps(utc: Instant, elapsed: Duration) = Unit
        override suspend fun anclarServidor(utc: Instant) = Unit
    }

    private val programador = ProgramadorFalso()
    private val turno = TurnoDeEnvio()

    /** Ventana de 60 s (ReanudarSincronizacionSegundosMax) y azar fijo en la mitad → 30 s. */
    private fun caso(estado: EstadoReintentos, hora: Instant? = ahora) =
        ReanudarAlVolverRedUseCase(estado, programador, turno, RelojFijo(hora), Uniforme { 0.5 }, Duration.ofSeconds(60))

    @Test
    fun `olvida la espera larga de la escalera y envía dentro de la ventana`() = runTest {
        // Arrange: estaba en el escalón de 2 h por falta de red.
        val estado = EstadoReintentosMemoria(pasoGuardado = 4, noAntesDeGuardado = ahora.plusSeconds(7200))

        // Act
        caso(estado).ejecutar()

        // Assert
        assertEquals(0, estado.pasoGuardado)
        assertEquals(ahora.plusSeconds(30), estado.noAntesDeGuardado)
        assertEquals(listOf(Duration.ofSeconds(30)), programador.reintentos)
    }

    @Test
    fun `respeta una espera corta que pidió el servidor`() = runTest {
        // Arrange: un 503 pidió 45 s; cabe en la ventana de 60 s, así que se cumple entera (FR-035).
        val estado = EstadoReintentosMemoria(pasoGuardado = 0, noAntesDeGuardado = ahora.plusSeconds(45))

        // Act
        caso(estado).ejecutar()

        // Assert
        assertEquals(ahora.plusSeconds(45), estado.noAntesDeGuardado)
        assertEquals(listOf(Duration.ofSeconds(45)), programador.reintentos)
    }

    @Test
    fun `sin hora confiable reinicia la escalera y envía igual`() = runTest {
        // Arrange
        val estado = EstadoReintentosMemoria(pasoGuardado = 2, noAntesDeGuardado = ahora.plusSeconds(600))

        // Act
        caso(estado, hora = null).ejecutar()

        // Assert
        assertEquals(0, estado.pasoGuardado)
        assertNull(estado.noAntesDeGuardado)
        assertEquals(listOf(Duration.ofSeconds(30)), programador.reintentos)
    }

    @Test
    fun `si ya hay un envío en curso no lo interrumpe`() = runTest {
        // Arrange: otro envío tiene el turno (R-009: «si está RUNNING, no hace nada»).
        val estado = EstadoReintentosMemoria(pasoGuardado = 4, noAntesDeGuardado = ahora.plusSeconds(7200))
        val enCurso = CompletableDeferred<Unit>()
        val envio = launch { turno.siEstaLibre { enCurso.await() } }
        testScheduler.runCurrent()

        // Act
        caso(estado).ejecutar()

        // Assert
        assertTrue(programador.reintentos.isEmpty())
        assertEquals(4, estado.pasoGuardado)
        enCurso.complete(Unit)
        envio.join()
    }
}
