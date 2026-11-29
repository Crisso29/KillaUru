package pe.killauru.app.deteccion.datos

import androidx.test.core.app.ApplicationProvider
import kotlinx.coroutines.test.runTest
import org.junit.After
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import pe.killauru.app.soporte.bdEnMemoriaConReglas
import pe.killauru.app.soporte.eventoGuardado
import pe.killauru.app.soporte.uuid
import kotlin.test.assertEquals
import kotlin.test.assertTrue

/**
 * T060 · FR-021, FR-022, FR-029; R-007, BD-A6: cómo se toma un lote en la base real (Room en memoria con los
 * disparadores de la app). Un lote es de UN seudónimo (D2): el del pendiente más antiguo, en orden
 * `detectadoUtc, eventoId`, y en la misma transacción sus eventos pasan a ENVIANDO.
 */
@RunWith(RobolectricTestRunner::class)
class EventoDaoLoteTest {
    private val bd = bdEnMemoriaConReglas(ApplicationProvider.getApplicationContext())
    private val dao = bd.eventoDao()
    private val ahora = 9_000_000L

    @After
    fun cerrar() = bd.close()

    private suspend fun guardar(vararg eventos: EventoEntity) = eventos.forEach { dao.insertar(it) }

    private fun ids(vararg nombres: String) = nombres.map(::uuid)

    @Test
    fun `toma solo el seudónimo del pendiente más antiguo, en orden`() = runTest {
        // Arrange: "nuevo" tiene el evento más antiguo; "viejo" detectó después.
        guardar(eventoGuardado("v1", "viejo", 300), eventoGuardado("n2", "nuevo", 200),
            eventoGuardado("n1", "nuevo", 100), eventoGuardado("n0", "nuevo", 200))

        // Act
        val lote = dao.tomarLote(max = 50, ahoraMs = ahora)

        // Assert: primero el más antiguo; los dos detectados a la vez, por eventoId (desempate). "viejo" no entra.
        val empate = ids("n0", "n2").sorted()
        assertEquals(ids("n1") + empate, lote.map { it.eventoId })
    }

    @Test
    fun `lo tomado queda ENVIANDO y no se vuelve a tomar`() = runTest {
        // Arrange
        guardar(eventoGuardado("a", "s1", 100), eventoGuardado("b", "s1", 200), eventoGuardado("c", "s1", 300))

        // Act
        val primero = dao.tomarLote(max = 2, ahoraMs = ahora)
        val segundo = dao.tomarLote(max = 2, ahoraMs = ahora)

        // Assert
        assertEquals(ids("a", "b"), primero.map { it.eventoId })
        assertEquals(ids("c"), segundo.map { it.eventoId })
        assertEquals(3, dao.contarEnviando())
        assertTrue(primero.all { it.estado == 1 && it.estadoDesde == ahora })
    }

    @Test
    fun `sin pendientes devuelve un lote vacío`() = runTest {
        // Arrange: solo un evento, ya en vuelo.
        guardar(eventoGuardado("x", "s1", 100))
        dao.tomarLote(max = 50, ahoraMs = ahora)

        // Act
        val lote = dao.tomarLote(max = 50, ahoraMs = ahora)

        // Assert
        assertTrue(lote.isEmpty())
    }

    @Test
    fun `recuperarEnviando devuelve a PENDING lo que quedó a medias`() = runTest {
        // Arrange
        guardar(eventoGuardado("a", "s1", 100), eventoGuardado("b", "s1", 200))
        dao.tomarLote(max = 50, ahoraMs = ahora)

        // Act
        dao.recuperarEnviando(ahora)

        // Assert
        assertEquals(0, dao.contarEnviando())
        assertEquals(2, dao.contarPendientes())
    }

    @Test
    fun `expirar marca solo lo detectado antes del límite`() = runTest {
        // Arrange
        guardar(eventoGuardado("viejo", "s1", 100), eventoGuardado("justo", "s1", 500), eventoGuardado("nuevo", "s1", 900))

        // Act
        dao.expirar(limiteMs = 500, ahoraMs = ahora)

        // Assert: el límite no expira (es «antes de»).
        assertEquals(ids("justo", "nuevo"), dao.tomarLote(max = 50, ahoraMs = ahora).map { it.eventoId })
    }

    @Test
    fun `expirar no toca lo que está ENVIANDO ni falla por eso`() = runTest {
        // Arrange: un lote viejo en vuelo (data-model §5: solo expira PENDING; ENVIANDO → EXPIRADO no es válido).
        guardar(eventoGuardado("enVuelo", "s1", 100), eventoGuardado("pendiente", "s2", 200))
        dao.tomarLote(max = 1, ahoraMs = ahora)

        // Act
        dao.expirar(limiteMs = 500, ahoraMs = ahora)

        // Assert
        assertEquals(1, dao.contarEnviando())
        assertEquals(0, dao.contarPendientes())
    }
}
