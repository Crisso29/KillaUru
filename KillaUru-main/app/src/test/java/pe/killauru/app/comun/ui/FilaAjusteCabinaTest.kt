package pe.killauru.app.comun.ui

import androidx.compose.foundation.layout.Column
import androidx.compose.ui.test.assertHeightIsAtLeast
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import pe.killauru.app.comun.ui.tema.KillaUruTema
import kotlin.test.assertEquals

/** Filas de Ajustes en Cabina: misma forma de hoy, letra más grande y filas de 60 para tocar. Patrón AAA; Robolectric. */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [33])
class FilaAjusteCabinaTest {
    @get:Rule val compose = createComposeRule()

    private fun mostrar() = compose.setContent {
        KillaUruTema {
            Column {
                TituloSeccion("Detección")
                FilaAjuste("Mi vehículo", detalle = "Solo Liviano detecta y envía", alPulsar = {})
            }
        }
    }

    @Test fun `el titulo de la fila se lee en 17`() {
        // Arrange
        mostrar()
        // Act
        val estilo = compose.estiloDe("Mi vehículo")
        // Assert
        assertEquals(17.sp, estilo.fontSize)
    }

    @Test fun `la fila que se toca mide al menos 60 de alto`() {
        // Arrange + Act
        mostrar()
        // Assert
        compose.onNodeWithText("Mi vehículo").assertHeightIsAtLeast(60.dp)
    }

    @Test fun `el titulo de cada grupo se lee en 13`() {
        // Arrange
        mostrar()
        // Act
        val estilo = compose.estiloDe("DETECCIÓN")
        // Assert
        assertEquals(13.sp, estilo.fontSize)
    }
}
