package pe.killauru.app.sincronizacion.datos

import androidx.work.WorkInfo
import org.junit.After
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import pe.killauru.app.sincronizacion.datos.EntornoSincronizacion.Companion.ENVIANDO
import pe.killauru.app.sincronizacion.datos.EntornoSincronizacion.Companion.PENDING
import pe.killauru.app.sincronizacion.datos.EntornoSincronizacion.Companion.SYNCED
import pe.killauru.app.sincronizacion.datos.EntornoSincronizacion.Companion.TRABAJO_SYNC
import kotlin.test.assertEquals

/**
 * T062 · FR-038; R-009: si Android corta el trabajo a mitad del envío, nada queda en ENVIANDO; y aunque el periódico
 * y el de evento nuevo despierten juntos, sale un solo envío.
 */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [33])
class SincronizacionWorkerCorteTest {
    private val e = EntornoSincronizacion()

    @After
    fun cerrar() = e.cerrar()

    @Test
    fun `trabajo detenido a mitad del envío devuelve los eventos a PENDING`() {
        // Arrange: el lote queda en el aire.
        e.pendientes("a", "b")
        e.api.retener()
        e.programador.eventoGuardado()
        val trabajo = e.reintento()
        e.driver.setAllConstraintsMet(trabajo.id)
        e.esperarHasta { e.api.llamadas.get() == 1 }
        val enVuelo = e.contar(ENVIANDO)

        // Act: Android detiene el trabajo.
        e.wm.cancelWorkById(trabajo.id)
        e.esperarHasta { e.contar(ENVIANDO) == 0 }

        // Assert
        assertEquals(2, enVuelo)
        assertEquals(2, e.contar(PENDING))
    }

    @Test
    fun `el periódico y el de evento nuevo juntos mandan un solo envío a la vez`() {
        // Arrange: el primer lote queda en el aire y mientras tanto se detecta otro bache.
        e.pendientes("a")
        e.api.retener()
        e.programador.programar()
        e.programador.eventoGuardado()
        val periodico = e.trabajos(TRABAJO_SYNC).single()
        val unico = e.reintento()
        e.driver.setAllConstraintsMet(unico.id)
        e.esperarHasta { e.api.llamadas.get() == 1 }
        e.pendientes("b")

        // Act: despierta el periódico mientras el otro sigue enviando.
        e.driver.setAllConstraintsMet(periodico.id)
        e.esperarHasta { e.prefs.lecturas.get() == 2 && e.estadoDe(periodico.id) != WorkInfo.State.RUNNING }
        val mientras = e.api.llamadas.get()
        e.api.soltar()
        e.esperarHasta { e.terminado(unico.id) }

        // Assert: el periódico no mandó «b» en paralelo; lo mandó el primero al terminar su lote.
        assertEquals(1, mientras)
        assertEquals(2, e.api.llamadas.get())
        assertEquals(2, e.contar(SYNCED))
    }

    @Test
    fun `programar dos veces deja un solo envío periódico`() {
        // Arrange
        e.programador.programar()

        // Act: la app vuelve a abrirse.
        e.programador.programar()

        // Assert
        assertEquals(1, e.trabajos(TRABAJO_SYNC).size)
    }
}
