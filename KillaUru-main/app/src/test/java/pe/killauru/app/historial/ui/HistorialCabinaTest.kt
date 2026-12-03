package pe.killauru.app.historial.ui

import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.unit.sp
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import pe.killauru.app.comun.ui.estiloDe
import pe.killauru.app.comun.ui.tema.FuenteDatos
import pe.killauru.app.comun.ui.tema.FuenteTitulos
import pe.killauru.app.comun.ui.tema.KillaUruTema
import pe.killauru.app.historial.dominio.ViajeRecorrido
import pe.killauru.app.sesion.dominio.Rol
import pe.killauru.app.soporte.RecorridosMemoria
import pe.killauru.app.soporte.SesionMemoria
import pe.killauru.app.soporte.SesionesDePrueba
import kotlin.test.assertEquals

/**
 * Mis viajes en Cabina: la misma pantalla de hoy, con título grande, cifras en la letra de datos (Overpass Mono) y el
 * tramo de cada viaje en Overpass. Patrón AAA; Robolectric.
 */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [33])
class HistorialCabinaTest {
    @get:Rule val compose = createComposeRule()

    private fun mostrar() {
        val ida = ViajeRecorrido("v1", inicioMs = 1_764_300_000_000, finMs = 1_764_305_100_000, kmDesde = 268.0, kmHasta = 333.0, eventos = 3)
        val otro = ViajeRecorrido("v2", inicioMs = 1_763_700_000_000, finMs = 1_763_703_500_000, kmDesde = 140.0, kmHasta = 196.0, eventos = 2)
        val viewModel = HistorialViewModel(RecorridosMemoria(ida, otro), SesionMemoria(SesionesDePrueba.de(Rol.ConductorRegistrado)))
        compose.setContent { KillaUruTema { HistorialPantalla(viewModel = viewModel) } }
        compose.waitForIdle()
    }

    @Test fun `el titulo de la pantalla es grande como en Cabina`() {
        // Arrange
        mostrar()
        // Act
        val estilo = compose.estiloDe("Mis viajes")
        // Assert
        assertEquals(34.sp, estilo.fontSize)
    }

    @Test fun `los km y los baches van en la letra de datos`() {
        // Arrange
        mostrar()
        // Act
        val km = compose.estiloDe("121 km") // 65 + 56
        val baches = compose.estiloDe("3") // los del primer viaje
        // Assert
        assertEquals(FuenteDatos, km.fontFamily)
        assertEquals(FuenteDatos, baches.fontFamily)
    }

    @Test fun `el tramo de cada viaje va en Overpass`() {
        // Arrange
        mostrar()
        // Act
        val estilo = compose.estiloDe("Vinchos → Ayacucho")
        // Assert
        assertEquals(FuenteTitulos, estilo.fontFamily)
    }
}
