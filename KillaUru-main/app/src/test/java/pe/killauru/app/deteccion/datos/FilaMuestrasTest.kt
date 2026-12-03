package pe.killauru.app.deteccion.datos

import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.delay
import kotlinx.coroutines.runBlocking
import kotlinx.coroutines.withTimeout
import org.junit.Test
import java.util.concurrent.atomic.AtomicInteger
import kotlin.test.assertEquals

/**
 * FR-009 — el sensor entrega muestras desde su propio hilo, 50 por segundo. Antes cada una se procesaba en una
 * corrutina aparte: varias escribían a la vez en el búfer de ventanas y la app se cerraba («Attempt to read from null
 * array» en DescomposicionEjes, celular C1, 2026-12-03). La fila las procesa una por una y en el orden en que llegan.
 * Patrón AAA.
 */
class FilaMuestrasTest {

    @Test fun `procesa todas las muestras una a la vez y en orden`() = runBlocking {
        // Arrange
        val scope = CoroutineScope(SupervisorJob() + Dispatchers.Default)
        val recibidas = mutableListOf<Int>()
        val enProceso = AtomicInteger(0)
        var maximoSimultaneo = 0
        val fila = FilaMuestras<Int>(scope) { muestra ->
            maximoSimultaneo = maxOf(maximoSimultaneo, enProceso.incrementAndGet())
            recibidas += muestra
            enProceso.decrementAndGet()
        }
        // Act: 5 000 muestras seguidas desde el hilo del sensor
        repeat(5_000) { fila.enviar(it) }
        withTimeout(5_000) { while (recibidas.size < 5_000) delay(10) }
        scope.cancel()
        // Assert
        assertEquals((0 until 5_000).toList(), recibidas)
        assertEquals(1, maximoSimultaneo)
    }
}
