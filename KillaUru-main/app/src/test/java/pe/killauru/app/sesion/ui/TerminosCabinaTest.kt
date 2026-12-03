package pe.killauru.app.sesion.ui

import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.text.TextLayoutResult
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.sp
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import pe.killauru.app.comun.ui.tema.FuenteTitulos
import pe.killauru.app.comun.ui.tema.KillaUruTema
import kotlin.test.assertEquals

/**
 * Términos en Cabina: misma pantalla de hoy (texto legal completo, FR-001), solo con la letra de Cabina.
 * Casillas en 17, viñetas en 16 y títulos de cada documento en Overpass. Patrón AAA; Robolectric.
 */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [33])
class TerminosCabinaTest {
    @get:Rule val compose = createComposeRule()

    private fun estiloDe(texto: String): TextStyle {
        val resultados = mutableListOf<TextLayoutResult>()
        compose.onNodeWithText(texto, useUnmergedTree = true).fetchSemanticsNode()
            .config[SemanticsActions.GetTextLayoutResult].action?.invoke(resultados)
        return resultados.first().layoutInput.style
    }

    private fun mostrar() = compose.setContent {
        KillaUruTema { TerminosPantalla("Usas la app gratis.", "No guardamos tu nombre.", version = "1.2", onAceptar = {}) }
    }

    @Test fun `las casillas se leen en 17`() {
        // Arrange
        mostrar()
        // Act
        val estilo = estiloDe("Acepto los términos de uso")
        // Assert
        assertEquals(17.sp, estilo.fontSize)
    }

    @Test fun `el texto legal se lee en 16`() {
        // Arrange
        mostrar()
        // Act
        val estilo = estiloDe("Usas la app gratis.")
        // Assert
        assertEquals(16.sp, estilo.fontSize)
    }

    @Test fun `el titulo de cada documento va en Overpass`() {
        // Arrange
        mostrar()
        // Act
        val estilo = estiloDe("Aviso de privacidad")
        // Assert
        assertEquals(FuenteTitulos, estilo.fontFamily)
    }
}
