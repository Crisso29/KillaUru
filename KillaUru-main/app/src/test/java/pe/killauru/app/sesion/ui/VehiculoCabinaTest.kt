package pe.killauru.app.sesion.ui

import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.unit.sp
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import pe.killauru.app.comun.ui.estiloDe
import pe.killauru.app.comun.ui.tema.FuenteTitulos
import pe.killauru.app.comun.ui.tema.KillaUruTema
import kotlin.test.assertEquals

/**
 * «¿Qué manejas?» en Cabina: las mismas tres tarjetas de hoy, con letra más grande para leerlas de un vistazo.
 * Título en Overpass 21, descripción y efecto en 16. Patrón AAA; Robolectric.
 */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [33])
class VehiculoCabinaTest {
    @get:Rule val compose = createComposeRule()

    private fun mostrar() = compose.setContent { KillaUruTema { VehiculoPantalla(onSeleccionar = {}) } }

    @Test fun `el nombre de cada vehiculo va en Overpass 21`() {
        // Arrange
        mostrar()
        // Act
        val estilo = compose.estiloDe("Liviano")
        // Assert
        assertEquals(FuenteTitulos, estilo.fontFamily)
        assertEquals(21.sp, estilo.fontSize)
    }

    @Test fun `la descripcion y lo que hace se leen en 16`() {
        // Arrange
        mostrar()
        // Act
        val descripcion = compose.estiloDe("Auto, camioneta, station wagon o colectivo")
        val efecto = compose.estiloDe("Detecta baches, ve el mapa y recibe alertas")
        // Assert
        assertEquals(16.sp, descripcion.fontSize)
        assertEquals(16.sp, efecto.fontSize)
    }
}
