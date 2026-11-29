package pe.killauru.app.deteccion.datos

import androidx.test.core.app.ApplicationProvider
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.take
import kotlinx.coroutines.flow.toList
import kotlinx.coroutines.launch
import kotlinx.coroutines.test.UnconfinedTestDispatcher
import kotlinx.coroutines.test.runTest
import org.junit.After
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import pe.killauru.app.deteccion.dominio.EstadoLocal
import pe.killauru.app.deteccion.dominio.Evento
import pe.killauru.app.deteccion.dominio.TipoAnomalia
import pe.killauru.app.soporte.bdEnMemoriaConReglas
import pe.killauru.app.soporte.uuid
import java.time.Instant
import kotlin.test.assertEquals

/**
 * T045 · FR-019, FR-016: lo que detecta el celular se guarda en Room (en memoria, con los disparadores de la app) y
 * no se pierde; la lista de pendientes es un `Flow` que avisa sola cuando algo cambia (así la pantalla se actualiza
 * sin volver a preguntar) y el indicador cuenta solo los PENDING, no los que ya se están enviando.
 */
@RunWith(RobolectricTestRunner::class)
class EventoDaoTest {
    private val bd = bdEnMemoriaConReglas(ApplicationProvider.getApplicationContext())
    private val repositorio = RepositorioEventosRoom(bd.eventoDao()) { AHORA_MS }

    @After
    fun cerrar() = bd.close()

    private fun evento(nombre: String, detectadoMs: Long = 1_000L, severidad: Int = 3) = Evento(
        eventoId = uuid(nombre), detectadoUtc = Instant.ofEpochMilli(detectadoMs), lat = -13.1602, lon = -74.2251,
        precisionM = 6.5, tipo = TipoAnomalia.Hundimiento, severidad = severidad, confidence = 0.91,
        modeloVersion = "1.2.0", seudonimo = uuid("seudonimo"), estado = EstadoLocal.PENDING,
        estadoDesde = Instant.ofEpochMilli(detectadoMs),
    )

    @Test
    fun `lo guardado vuelve igual, campo por campo`() = runTest {
        // Arrange
        val original = evento("a")

        // Act
        repositorio.guardar(original)

        // Assert
        assertEquals(listOf(original), repositorio.pendientes().first())
    }

    @Test
    fun `guardar dos veces el mismo evento no lo duplica ni lo pisa`() = runTest {
        // Arrange: el servicio puede reintentar tras un reinicio; el primero manda (eventoId es la llave).
        repositorio.guardar(evento("a", severidad = 2))

        // Act
        repositorio.guardar(evento("a", severidad = 5))

        // Assert
        assertEquals(listOf(2), repositorio.pendientes().first().map { it.severidad })
    }

    @OptIn(ExperimentalCoroutinesApi::class)
    @Test
    fun `la lista de pendientes avisa sola al guardar y al empezar a enviar`() = runTest {
        // Arrange
        val vistas = mutableListOf<List<String>>()
        val observador = launch(UnconfinedTestDispatcher(testScheduler)) {
            repositorio.pendientes().take(4).toList().mapTo(vistas) { lista -> lista.map { it.eventoId } }
        }

        // Act: vacía → uno → dos (en orden de detección) → el lote se lleva los dos.
        repositorio.guardar(evento("tarde", detectadoMs = 2_000L))
        repositorio.guardar(evento("temprano", detectadoMs = 1_000L))
        repositorio.tomarLote(max = 50)
        observador.join()

        // Assert
        assertEquals(listOf(emptyList(), listOf(uuid("tarde")), listOf(uuid("temprano"), uuid("tarde")), emptyList()), vistas)
    }

    @Test
    fun `el indicador cuenta solo los pendientes`() = runTest {
        // Arrange: 3 detectados; 2 salen en un lote y uno de ellos ya llegó al servidor.
        listOf(evento("a", 1_000L), evento("b", 2_000L), evento("c", 3_000L)).forEach { repositorio.guardar(it) }
        repositorio.tomarLote(max = 2)
        repositorio.aplicarEstados(mapOf(uuid("a") to EstadoLocal.SYNCED))

        // Act
        val pendientes = repositorio.contarPendientes()

        // Assert
        assertEquals(1, pendientes)
        assertEquals(1, repositorio.contarEnviando())
    }

    private companion object {
        const val AHORA_MS = 9_000_000L
    }
}
