package pe.killauru.app.comun.datos.ubicacion

import com.google.android.gms.location.Priority
import org.junit.Test
import org.junit.runner.RunWith
import org.maplibre.android.location.engine.LocationEngineRequest
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import kotlin.test.assertEquals

/**
 * FR-009 (2026-11-30): la ubicación sale del motor de Google (GPS + wifi + antenas + sensores), con alta precisión,
 * como Google Maps. En viaje se pide cada 1 s; sin viaje cada 10 s (R-020).
 */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [33])
class PedidosUbicacionTest {

    @Test
    fun `en viaje pide alta precision cada segundo`() {
        // Arrange y Act
        val pedido = PedidosUbicacion.deteccion(enViaje = true)

        // Assert
        assertEquals(Priority.PRIORITY_HIGH_ACCURACY, pedido.priority)
        assertEquals(1_000L, pedido.intervalMillis)
        assertEquals(1_000L, pedido.minUpdateIntervalMillis)
    }

    @Test
    fun `sin viaje pide alta precision cada diez segundos`() {
        // Arrange y Act
        val pedido = PedidosUbicacion.deteccion(enViaje = false)

        // Assert
        assertEquals(Priority.PRIORITY_HIGH_ACCURACY, pedido.priority)
        assertEquals(10_000L, pedido.intervalMillis)
    }

    @Test
    fun `el pedido del mapa conserva la alta precision y el intervalo`() {
        // Arrange
        val delMapa = LocationEngineRequest.Builder(1_000L).setPriority(LocationEngineRequest.PRIORITY_HIGH_ACCURACY).build()

        // Act
        val pedido = PedidosUbicacion.desdeMapa(delMapa)

        // Assert
        assertEquals(Priority.PRIORITY_HIGH_ACCURACY, pedido.priority)
        assertEquals(1_000L, pedido.intervalMillis)
    }

    @Test
    fun `las demas prioridades del mapa se traducen a las de Google`() {
        // Arrange
        val equivalencias = mapOf(
            LocationEngineRequest.PRIORITY_BALANCED_POWER_ACCURACY to Priority.PRIORITY_BALANCED_POWER_ACCURACY,
            LocationEngineRequest.PRIORITY_LOW_POWER to Priority.PRIORITY_LOW_POWER,
            LocationEngineRequest.PRIORITY_NO_POWER to Priority.PRIORITY_PASSIVE,
        )

        // Act
        val traducidas = equivalencias.keys.associateWith {
            PedidosUbicacion.desdeMapa(LocationEngineRequest.Builder(5_000L).setPriority(it).build()).priority
        }

        // Assert
        assertEquals(equivalencias, traducidas)
    }
}
