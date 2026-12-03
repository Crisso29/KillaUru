package pe.killauru.app.deteccion.ui

import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import pe.killauru.app.comun.ui.estiloDe
import pe.killauru.app.comun.ui.tema.KillaUruTema
import pe.killauru.app.deteccion.dominio.IndicadorEstado
import kotlin.test.assertEquals

/**
 * Estados en Cabina: la misma pantalla de hoy, con el estado en letra de fila gruesa (se lee de un vistazo) y
 * «Detener» en la letra de botón. Patrón AAA; Robolectric.
 */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [33])
class EstadosCabinaTest {
    @get:Rule val compose = createComposeRule()

    @Test fun `el estado va en letra de fila gruesa y detener en letra de boton`() {
        // Arrange
        compose.setContent { KillaUruTema { EstadosPantalla(IndicadorEstado.Detectando) } }
        // Act
        val estado = compose.estiloDe("Detectando")
        val detener = compose.estiloDe("Detener")
        // Assert
        assertEquals(17.sp, estado.fontSize)
        assertEquals(FontWeight.Bold, estado.fontWeight)
        assertEquals(FontWeight(800), detener.fontWeight)
    }
}
