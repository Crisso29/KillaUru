package pe.killauru.app.deteccion.datos

import android.Manifest
import android.app.Application
import androidx.test.core.app.ApplicationProvider
import kotlinx.coroutines.test.runTest
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config
import pe.killauru.app.deteccion.dominio.PoliticaDeteccion
import pe.killauru.app.deteccion.dominio.SensoresCelular
import pe.killauru.app.sesion.dominio.CategoriaVehiculo
import pe.killauru.app.soporte.PreferenciasMemoria
import java.io.File
import kotlin.test.assertEquals
import kotlin.test.assertNull
import kotlin.test.assertTrue

/**
 * T053 · FR-008, FR-009 (HU-01 «0 toques»): al abrir la app, la detección se enciende sola si el vehículo detecta, no
 * está «Solo ver el mapa» y hay permiso de ubicación. Antes nadie encendía el servicio y, si se encendía, se apagaba
 * solo porque buscaba en el manifiesto del modelo una clave que ya no existe. Patrón AAA; Robolectric.
 */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [33])
class EncendidoDeteccionTest {
    private val app = ApplicationProvider.getApplicationContext<Application>()
    private val politica = PoliticaDeteccion(listOf("LIVIANO"))

    private fun encendedor(categoria: CategoriaVehiculo, soloVerMapa: Boolean = false, giroscopio: Boolean = true) =
        EncendedorDeteccion(app, PreferenciasMemoria().apply {
            this.categoria = categoria
            this.soloVerMapa = soloVerMapa
        }, politica, SensoresCelular { giroscopio })

    private fun conPermiso() = shadowOf(app).grantPermissions(Manifest.permission.ACCESS_FINE_LOCATION)

    private fun servicioEncendido() = shadowOf(app).nextStartedService?.component?.className

    @Test fun `el manifiesto del modelo que trae la app es valido`() {
        // Arrange
        val manifiesto = File("src/main/assets/modelo/manifiesto.json").readText()
        // Act
        val valido = ManifiestoModeloApk.valido(manifiesto) { true }
        // Assert
        assertTrue(valido)
    }

    @Test fun `con un liviano y permiso de ubicacion se enciende la deteccion`() = runTest {
        // Arrange
        conPermiso()
        // Act
        encendedor(CategoriaVehiculo.LIVIANO).encenderSiCorresponde()
        // Assert
        assertEquals(ServicioDeteccion::class.java.name, servicioEncendido())
    }

    @Test fun `con un pesado no se enciende porque no detecta`() = runTest {
        // Arrange
        conPermiso()
        // Act
        encendedor(CategoriaVehiculo.PESADO).encenderSiCorresponde()
        // Assert
        assertNull(servicioEncendido())
    }

    @Test fun `con solo ver el mapa no se enciende`() = runTest {
        // Arrange
        conPermiso()
        // Act
        encendedor(CategoriaVehiculo.LIVIANO, soloVerMapa = true).encenderSiCorresponde()
        // Assert
        assertNull(servicioEncendido())
    }

    @Test fun `sin permiso de ubicacion no se enciende`() = runTest {
        // Arrange: sin conceder permisos.
        // Act
        encendedor(CategoriaVehiculo.LIVIANO).encenderSiCorresponde()
        // Assert
        assertNull(servicioEncendido())
    }

    @Test fun `sin giroscopio no se enciende y no sube nada`() = runTest {
        // Arrange: un celular sin giroscopio, con todo lo demás en verde
        conPermiso()
        // Act
        encendedor(CategoriaVehiculo.LIVIANO, giroscopio = false).encenderSiCorresponde()
        // Assert
        assertNull(servicioEncendido())
    }
}
