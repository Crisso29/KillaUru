package pe.killauru.app.mapa.ui

import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import pe.killauru.app.actualizador.ui.MapaSinConexionPantalla
import pe.killauru.app.actualizador.ui.PantallaDescargaUi
import pe.killauru.app.comun.ui.estiloDe
import pe.killauru.app.comun.ui.tema.FuenteDatos
import pe.killauru.app.comun.ui.tema.KillaUruTema
import pe.killauru.app.mapa.dominio.EstadoDescarga
import kotlin.test.assertEquals

/**
 * Mapa sin descargar en Cabina: las mismas dos pantallas de hoy (y sus ilustraciones), con título grande, el porcentaje
 * en la letra de datos y los enlaces en la letra de botón. Patrón AAA; Robolectric.
 */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [33])
class SinMapaCabinaTest {
    @get:Rule val compose = createComposeRule()

    @Test fun `aun no tienes el mapa tiene titulo grande y el enlace en letra de boton`() {
        // Arrange
        compose.setContent { KillaUruTema { SinMapaPantalla(PantallaDescargaUi(), {}, {}) } }
        // Act
        val titulo = compose.estiloDe("Aún no tienes el mapa")
        val moviles = compose.estiloDe("Usar datos móviles")
        // Assert
        assertEquals(34.sp, titulo.fontSize)
        assertEquals(FontWeight(800), moviles.fontWeight)
    }

    @Test fun `en el primer uso el titulo es grande y el porcentaje va en la letra de datos`() {
        // Arrange
        compose.setContent {
            KillaUruTema { MapaSinConexionPantalla(PantallaDescargaUi(EstadoDescarga.Descargando(62, 2_362_855)), {}, {}) }
        }
        // Act
        val titulo = compose.estiloDe("Descarga el mapa para usarlo sin señal")
        val porcentaje = compose.estiloDe("62 %")
        // Assert
        assertEquals(34.sp, titulo.fontSize)
        assertEquals(FuenteDatos, porcentaje.fontFamily)
    }
}
